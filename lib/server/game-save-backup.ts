import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

import { readGameSaveBackupConfig } from '@/lib/server/config-rw'
import { tryLockGameSave } from '@/lib/server/game-save-lock'

export type GameSaveSnapshot = {
  id: string
  createdAt: string
  legacy: boolean
}

const snapshotIdPattern = /^\d{13}-[a-f0-9-]{36}$/

export function resolveSaveHistory(root: string, gameId: number) {
  return path.join(path.resolve(root), '.vnweb-save-history', String(gameId))
}

function isWithin(parent: string, child: string) {
  const relative = path.relative(parent, child)
  return relative === '' || (!path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..')
}

async function directoryExists(directory: string) {
  const entry = await fs.lstat(directory).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null
    throw error
  })
  if (!entry) return false
  if (!entry.isDirectory() || entry.isSymbolicLink()) throw new Error('存档位置不是普通目录')
  return true
}

async function copySaveDirectory(source: string, destination: string) {
  await fs.cp(source, destination, {
    recursive: true,
    filter: async (entry) => {
      const stat = await fs.lstat(entry)
      if (stat.isDirectory() || stat.isFile()) return true
      throw new Error('存档包含链接或特殊文件，无法安全复制')
    },
  })
}

async function assertSeparateDirectories(root: string, live: string) {
  const [backupRoot, liveParent] = await Promise.all([
    fs.realpath(root),
    fs.realpath(path.dirname(live)),
  ])
  const realLive = path.join(liveParent, path.basename(live))
  if (isWithin(backupRoot, realLive) || isWithin(realLive, backupRoot)) {
    throw new Error('存档目录与备份目录不能互相包含')
  }
}

async function createSnapshot(root: string, gameId: number, live: string) {
  const history = resolveSaveHistory(root, gameId)
  await fs.mkdir(history, { recursive: true })
  if (!isWithin(await fs.realpath(root), await fs.realpath(history))) {
    throw new Error('备份位置不在备份目录内')
  }
  const id = Date.now() + '-' + randomUUID()
  const staged = await fs.mkdtemp(path.join(history, '.pending-'))
  try {
    await copySaveDirectory(live, path.join(staged, 'save'))
    await fs.rename(path.join(staged, 'save'), path.join(history, id))
  } finally {
    await fs.rm(staged, { recursive: true, force: true }).catch(console.error)
  }
}

function legacyDirectory(root: string, title: string, live: string) {
  const name = title.replace(/[<>:"/\\|?*]/g, '_')
  if (!name.trim() || name === '.' || name === '..' || /[ .]$/.test(name)) return null
  return path.join(path.resolve(root), name, path.basename(live))
}

export async function listGameSaveSnapshots(
  root: string,
  gameId: number,
  title: string,
  live: string,
) {
  const history = resolveSaveHistory(root, gameId)
  const entries = await fs
    .readdir(history, { withFileTypes: true })
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return []
      throw error
    })
  const snapshots: GameSaveSnapshot[] = entries
    .filter((entry) => entry.isDirectory() && snapshotIdPattern.test(entry.name))
    .map((entry) => ({
      id: entry.name,
      createdAt: new Date(Number(entry.name.slice(0, 13))).toISOString(),
      legacy: false,
    }))

  const legacy = legacyDirectory(root, title, live)
  if (legacy && (await directoryExists(legacy))) {
    snapshots.push({
      id: 'legacy',
      createdAt: (await fs.stat(legacy)).mtime.toISOString(),
      legacy: true,
    })
  }

  return snapshots.sort((left, right) => right.createdAt.localeCompare(left.createdAt))
}

export async function backupGameSave(gameId: number, saveDir: string): Promise<void> {
  const config = await readGameSaveBackupConfig()
  if (!config.enabled || !config.directory.trim() || !saveDir.trim()) return

  const release = tryLockGameSave(gameId)
  if (!release) throw new Error('存档正在使用')
  try {
    if (!path.isAbsolute(saveDir)) throw new Error('存档路径必须是绝对路径')
    const live = path.resolve(saveDir)
    if (!(await directoryExists(live))) throw new Error('游戏存档目录不存在')
    await fs.mkdir(config.directory, { recursive: true })
    await assertSeparateDirectories(config.directory, live)
    await createSnapshot(config.directory, gameId, live)
  } finally {
    release()
  }
}

export async function restoreGameSaveSnapshot(
  root: string,
  gameId: number,
  title: string,
  saveDir: string,
  id: string,
) {
  const live = path.resolve(saveDir)
  const source =
    id === 'legacy'
      ? legacyDirectory(root, title, live)
      : snapshotIdPattern.test(id)
        ? path.join(resolveSaveHistory(root, gameId), id)
        : null
  if (!source || !(await directoryExists(source))) return false

  await assertSeparateDirectories(root, live)
  if (!isWithin(await fs.realpath(root), await fs.realpath(source))) {
    throw new Error('备份位置不在备份目录内')
  }
  const liveExists = await directoryExists(live)
  const stage = await fs.mkdtemp(path.join(path.dirname(live), '.vnweb-restore-'))
  const previous = path.join(stage, 'previous')
  let preserveStage = false

  try {
    const incoming = path.join(stage, 'incoming')
    await copySaveDirectory(source, incoming)
    if (liveExists) {
      await createSnapshot(root, gameId, live)
      await fs.rename(live, previous)
      preserveStage = true
    }

    try {
      await fs.rename(incoming, live)
      preserveStage = false
    } catch (error) {
      if (preserveStage) {
        try {
          await fs.rename(previous, live)
          preserveStage = false
        } catch (rollbackError) {
          console.error('[GameSaveBackup] Rollback failed:', rollbackError)
          throw new Error('恢复未完成，原存档保留在 ' + previous, { cause: error })
        }
      }
      throw error
    }

    return true
  } finally {
    if (!preserveStage) await fs.rm(stage, { recursive: true, force: true }).catch(console.error)
  }
}
