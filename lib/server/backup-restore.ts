import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import {
  getPendingRestoreDir,
  readRestoreSettings,
  removeRestoreDirectory,
  statIfPresent,
  writeBackupRestoreResult,
} from '@/lib/server/backup-restore-queue'
import {
  isSafeBackupSettingsFileName,
  resolveBackupSettingsTargetPath,
} from '@/lib/server/backup-settings-files'
import { readGameSaveBackupConfig } from '@/lib/server/config-rw'
import { getDbPath } from '@/lib/server/database-config.mjs'
import { getAssetsDir, getLegacyPublicAssetsDir } from '@/lib/server/runtime-paths.mjs'

type RestoreFile = {
  source: string | null
  target: string
  backupName: string
}

type RestoreOperation = RestoreFile & {
  previous: string
  incoming: string
  hadOriginal: boolean
}

async function collectFiles(
  source: string,
  target: string,
  backupName: string,
): Promise<RestoreFile[]> {
  const info = await statIfPresent(source)
  if (!info) return []
  if (info.isFile()) return [{ source, target, backupName }]
  if (!info.isDirectory()) throw new Error('备份中包含不支持的文件类型')

  const targetInfo = await statIfPresent(target)
  if (targetInfo && !targetInfo.isDirectory()) {
    throw new Error(`无法将目录恢复到非目录位置：${target}`)
  }

  const result: RestoreFile[] = []
  const entries = await fs.readdir(/*turbopackIgnore: true*/ source)
  for (const name of entries) {
    result.push(
      ...(await collectFiles(
        path.join(source, name),
        path.join(target, name),
        path.join(backupName, name),
      )),
    )
  }
  return result
}

async function preserveInstanceSettings(source: string, target: string, pendingDir: string) {
  const restored = await readRestoreSettings(source)
  const current = (await statIfPresent(target)) ? await readRestoreSettings(target) : {}
  delete restored.dbFileName
  if (current.dbFileName !== undefined) restored.dbFileName = current.dbFileName

  const app = { ...(restored.app as Record<string, unknown> | undefined) }
  const currentApp = current.app as Record<string, unknown> | undefined
  for (const key of ['port', 'allowedIps', 'restrictedAllowedIps', 'blockedIps']) {
    delete app[key]
    if (currentApp?.[key] !== undefined) app[key] = currentApp[key]
  }
  restored.app = app

  const result = path.join(pendingDir, 'restored-general.json')
  await fs.writeFile(/*turbopackIgnore: true*/ result, JSON.stringify(restored, null, 2))
  return result
}

async function planRestore(pendingDir: string): Promise<RestoreOperation[]> {
  const pendingDatabase = path.join(pendingDir, 'local.db')
  const files: RestoreFile[] = []
  if (await statIfPresent(pendingDatabase)) {
    const liveDatabase = getDbPath()
    for (const suffix of ['-wal', '-shm', '-journal']) {
      files.push({ source: null, target: liveDatabase + suffix, backupName: 'local.db' + suffix })
    }
    files.push({ source: pendingDatabase, target: liveDatabase, backupName: 'local.db' })
  }

  const assetsDir = getAssetsDir()
  const publicAssetsDir = getLegacyPublicAssetsDir()
  files.push(...(await collectFiles(path.join(pendingDir, 'assets'), assetsDir, 'assets')))
  files.push(
    ...(await collectFiles(
      path.join(pendingDir, 'public-assets'),
      publicAssetsDir,
      'public-assets',
    )),
  )
  const pendingSaves = path.join(pendingDir, 'game-saves')
  if (await statIfPresent(pendingSaves)) {
    const config = await readGameSaveBackupConfig()
    if (config.enabled && config.directory.trim()) {
      files.push(
        ...(await collectFiles(pendingSaves, path.resolve(config.directory.trim()), 'game-saves')),
      )
    }
  }

  const pendingSettings = path.join(pendingDir, 'settings')
  if (await statIfPresent(pendingSettings)) {
    const entries = await fs.readdir(/*turbopackIgnore: true*/ pendingSettings, {
      withFileTypes: true,
    })
    for (const entry of entries) {
      if (!entry.isFile() || !isSafeBackupSettingsFileName(entry.name)) continue
      const target = resolveBackupSettingsTargetPath(entry.name)
      let source = path.join(pendingSettings, entry.name)
      if (path.basename(target).toLowerCase() === 'general.json') {
        source = await preserveInstanceSettings(source, target, pendingDir)
      }
      files.push({ source, target, backupName: path.join('settings', entry.name) })
    }
  }

  if (!files.length) throw new Error('备份中没有可应用的数据')
  const transactionId = randomUUID()
  const targets = new Set<string>()
  return Promise.all(
    files.map(async (file, index) => {
      const realTarget = path.resolve(file.target)
      const key = process.platform === 'win32' ? realTarget.toLowerCase() : realTarget
      const relative = path.relative(path.dirname(pendingDir), realTarget)
      if (
        !relative ||
        (!relative.startsWith('..' + path.sep) &&
          relative !== '..' &&
          !path.isAbsolute(relative)) ||
        targets.has(key)
      ) {
        throw new Error('备份恢复目标重叠')
      }
      targets.add(key)
      const original = await statIfPresent(realTarget)
      if (original && !original.isFile()) {
        throw new Error(`无法将文件恢复到非文件位置：${realTarget}`)
      }
      const sibling = path.join(
        path.dirname(realTarget),
        `.vnweb-restore-${transactionId}-${index}`,
      )
      return {
        ...file,
        target: realTarget,
        previous: sibling + '.old',
        incoming: sibling + '.new',
        hadOriginal: Boolean(original),
      }
    }),
  )
}

async function applyOperation(operation: RestoreOperation) {
  const { source, target, previous, incoming, hadOriginal } = operation
  if (source) {
    await fs.mkdir(/*turbopackIgnore: true*/ path.dirname(target), { recursive: true })
    await fs.copyFile(/*turbopackIgnore: true*/ source, /*turbopackIgnore: true*/ incoming)
  }
  if (hadOriginal) {
    await fs.rename(/*turbopackIgnore: true*/ target, /*turbopackIgnore: true*/ previous)
  }
  if (source) {
    await fs.rename(/*turbopackIgnore: true*/ incoming, /*turbopackIgnore: true*/ target)
  }
}

async function rollbackRestore(operations: RestoreOperation[]) {
  for (const { previous, incoming, target, hadOriginal, source } of [...operations].reverse()) {
    if (await statIfPresent(previous)) {
      await fs.rename(/*turbopackIgnore: true*/ previous, /*turbopackIgnore: true*/ target)
    } else if (!hadOriginal && source && !(await statIfPresent(incoming))) {
      await fs.rm(/*turbopackIgnore: true*/ target, { force: true })
    }
    await fs.rm(/*turbopackIgnore: true*/ incoming, { force: true })
  }
}

async function archiveOriginals(operations: RestoreOperation[]) {
  if (!operations.some((operation) => operation.hadOriginal)) return
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const backupDir = path.join(
    os.homedir(),
    'Documents',
    'VnBackups',
    `restore-before-${stamp}-${randomUUID()}`,
  )
  for (const { previous, backupName, hadOriginal } of operations) {
    if (!hadOriginal) continue
    const target = path.join(backupDir, backupName)
    await fs.mkdir(/*turbopackIgnore: true*/ path.dirname(target), { recursive: true })
    await fs.copyFile(/*turbopackIgnore: true*/ previous, /*turbopackIgnore: true*/ target)
  }
}

async function runPendingBackupRestore() {
  const pendingDir = getPendingRestoreDir()
  if (!(await statIfPresent(pendingDir))) return
  const journal = path.join(pendingDir, 'operations.json')
  const committed = path.join(pendingDir, 'committed')
  let operations: RestoreOperation[] = []

  if (await statIfPresent(journal)) {
    operations = JSON.parse(
      await fs.readFile(/*turbopackIgnore: true*/ journal, 'utf8'),
    ) as RestoreOperation[]
  }
  if (!(await statIfPresent(committed))) {
    try {
      if (operations.length) throw new Error('上次备份恢复在应用期间中断')
      operations = await planRestore(pendingDir)
      const nextJournal = path.join(pendingDir, 'operations.tmp')
      await fs.writeFile(/*turbopackIgnore: true*/ nextJournal, JSON.stringify(operations))
      await fs.rename(/*turbopackIgnore: true*/ nextJournal, /*turbopackIgnore: true*/ journal)
      for (const operation of operations) await applyOperation(operation)
      await archiveOriginals(operations)
      await fs.writeFile(/*turbopackIgnore: true*/ committed, '', { flag: 'wx' })
    } catch (error) {
      if (await statIfPresent(journal)) await rollbackRestore(operations)
      console.error('Backup restore failed:', error)
      await writeBackupRestoreResult({ status: 'error', message: '备份恢复失败，原有文件已保留' })
      await removeRestoreDirectory(pendingDir)
      return
    }
  }

  for (const { previous } of operations) {
    await fs.rm(/*turbopackIgnore: true*/ previous, { force: true })
  }
  await writeBackupRestoreResult({ status: 'success', message: '备份已恢复' })
  await removeRestoreDirectory(pendingDir)
}

let activeRestore: Promise<void> | undefined

export function applyPendingBackupRestore() {
  activeRestore ??= runPendingBackupRestore().finally(() => {
    activeRestore = undefined
  })
  return activeRestore
}
