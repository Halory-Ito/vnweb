import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'

import { isSafeBackupSettingsFileName } from '@/lib/server/backup-settings-files'
import { getAppRootDir, getTempDir } from '@/lib/server/runtime-paths.mjs'

import type { ExtractedSyncArchive } from '@/lib/server/sync-backup-archive'
import type { BackupRestoreStatus } from '@/types'

const runNode = promisify(execFile)

export class BackupRestorePendingError extends Error {
  constructor() {
    super('已有备份等待恢复，请先重启 vnweb')
  }
}

export function getPendingRestoreDir() {
  return path.join(getTempDir(), 'pending-restore')
}

export async function statIfPresent(file: string) {
  try {
    return await fs.lstat(/*turbopackIgnore: true*/ file)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    return null
  }
}

export async function removeRestoreDirectory(directory: string) {
  const root = getTempDir()
  if (
    path.dirname(directory) !== root ||
    path.relative(root, await fs.realpath(/*turbopackIgnore: true*/ root)) !== ''
  ) {
    throw new Error('无法清理备份恢复临时目录')
  }
  await fs.rm(/*turbopackIgnore: true*/ directory, { recursive: true, force: true })
}

export async function readRestoreSettings(file: string): Promise<Record<string, unknown>> {
  const content = await fs.readFile(/*turbopackIgnore: true*/ file, 'utf8')
  const parsed: unknown = JSON.parse(content.replace(/^\uFEFF/, ''))
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`设置文件格式无效：${path.basename(file)}`)
  }
  return parsed as Record<string, unknown>
}

async function validateDatabase(source: string) {
  // The validator runs in a separate process so Windows releases all SQLite file handles.
  try {
    await runNode(
      process.execPath,
      [
        '-e',
        `
          const { createClient } = require('@libsql/client')
          const { pathToFileURL } = require('node:url')
          const client = createClient({ url: pathToFileURL(process.argv[1]).href })
          Promise.all([
            client.execute('PRAGMA quick_check'),
            client.execute("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'game_info'"),
          ]).then(([integrity, schema]) => {
            if (integrity.rows.length !== 1 || integrity.rows[0].quick_check !== 'ok' || !schema.rows.length) {
              process.exitCode = 1
            }
          }).catch(() => { process.exitCode = 1 }).finally(() => client.close())
        `,
        source,
      ],
      { cwd: getAppRootDir(), windowsHide: true },
    )
  } catch {
    throw new Error('备份中的 SQLite 数据库无效或无法读取')
  }
}

export async function getBackupRestoreStatus(): Promise<BackupRestoreStatus | null> {
  if (await statIfPresent(getPendingRestoreDir())) {
    return { status: 'pending', message: '备份已准备就绪，重启 vnweb 后应用' }
  }
  const result = path.join(getTempDir(), 'restore-result.json')
  if (!(await statIfPresent(result))) return null
  return JSON.parse(
    await fs.readFile(/*turbopackIgnore: true*/ result, 'utf8'),
  ) as BackupRestoreStatus
}

export async function writeBackupRestoreResult(result: BackupRestoreStatus) {
  const target = path.join(getTempDir(), 'restore-result.json')
  const temporary = path.join(getTempDir(), `restore-result-${randomUUID()}.tmp`)
  await fs.writeFile(/*turbopackIgnore: true*/ temporary, JSON.stringify(result), { flag: 'wx' })
  await fs.rename(/*turbopackIgnore: true*/ temporary, /*turbopackIgnore: true*/ target)
}

export async function queueBackupRestore(extracted: ExtractedSyncArchive) {
  const pendingDir = getPendingRestoreDir()
  if (await statIfPresent(pendingDir)) throw new BackupRestorePendingError()
  await fs.mkdir(/*turbopackIgnore: true*/ getTempDir(), { recursive: true })
  const stagingDir = await fs.mkdtemp(
    /*turbopackIgnore: true*/ path.join(getTempDir(), 'restore-prepare-'),
  )
  let queued = false
  try {
    const sources = {
      assets: extracted.assetsDir,
      'public-assets': extracted.publicAssetsDir,
      'game-saves': extracted.gameSavesDir,
      settings: extracted.settingsDir,
      'local.db': extracted.dbPath,
    }
    for (const [name, source] of Object.entries(sources)) {
      if (!source || !(await statIfPresent(source))) continue
      await fs.cp(
        /*turbopackIgnore: true*/ source,
        /*turbopackIgnore: true*/ path.join(stagingDir, name),
        { recursive: true },
      )
    }
    if (extracted.dbPath) await validateDatabase(path.join(stagingDir, 'local.db'))
    const settingsDir = path.join(stagingDir, 'settings')
    if (await statIfPresent(settingsDir)) {
      for (const entry of await fs.readdir(/*turbopackIgnore: true*/ settingsDir, {
        withFileTypes: true,
      })) {
        if (
          entry.isFile() &&
          isSafeBackupSettingsFileName(entry.name) &&
          entry.name.endsWith('.json')
        ) {
          await readRestoreSettings(path.join(settingsDir, entry.name))
        }
      }
    }
    // A completed staging directory wins the rename. A second request cannot replace it.
    await fs.writeFile(/*turbopackIgnore: true*/ path.join(stagingDir, 'ready'), '')
    try {
      await fs.rename(/*turbopackIgnore: true*/ stagingDir, /*turbopackIgnore: true*/ pendingDir)
    } catch (error) {
      if (await statIfPresent(pendingDir)) throw new BackupRestorePendingError()
      throw error
    }
    queued = true
  } finally {
    if (!queued) await removeRestoreDirectory(stagingDir).catch(console.error)
  }
}
