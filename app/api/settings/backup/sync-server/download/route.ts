import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

import {
  isLibraryFolderLogoFilename,
  LEGACY_LIBRARY_FOLDER_LOGO_DIRECTORY,
  LIBRARY_FOLDER_LOGO_DIRECTORY,
} from '@/lib/library-folder-logo-path'
import {
  queueBackupRestore,
  removeRestoreDirectory,
  statIfPresent,
} from '@/lib/server/backup-restore-queue'
import { isSafeBackupSettingsFileName } from '@/lib/server/backup-settings-files'
import { getTempDir } from '@/lib/server/runtime-paths.mjs'
import {
  extractSyncBackupArchive,
  inspectSyncBackupArchive,
  SYNC_BACKUP_ARCHIVE_FILENAME,
  type ExtractedSyncArchive,
} from '@/lib/server/sync-backup-archive'
import {
  parseRemoteBackupMeta,
  resolveLatestRemoteBackup,
  SYNC_BACKUP_META_FILENAME,
} from '@/lib/server/sync-backup-meta'
import { getEnabledSyncClient, getEnabledSyncConfig } from '@/lib/sync-client'
import { createTask, finishTask, getTask, updateTask } from '@/lib/webdav-progress'

import type { SyncClient } from '@/lib/sync-client/types'

type RemoteDirectoryEntry = Awaited<ReturnType<SyncClient['listDirectory']>>[number]

async function restoreLegacyFilesWithProgress(params: {
  remoteBasePath: string
  client: SyncClient
  entries: RemoteDirectoryEntry[]
  extracted: ExtractedSyncArchive
  taskId: string
  totalBytes: number
}) {
  const { remoteBasePath, client, entries, extracted, taskId, totalBytes } = params
  const hasDirectory = (name: string) =>
    entries.some((entry) => entry.type === 'directory' && entry.basename === name)
  let completedBytes = 0

  const reportDownload = (inFlight: number, categoryLabel: string) => {
    const loaded =
      totalBytes > 0 ? Math.min(totalBytes, completedBytes + inFlight) : completedBytes + inFlight
    const ratio = totalBytes > 0 ? Math.min(1, loaded / totalBytes) : 0.5
    const percent = Math.min(95, 10 + Math.round(ratio * 85))
    updateTask(taskId, {
      stage: 'downloading',
      total: totalBytes,
      uploaded: loaded,
      transferred: loaded,
      percent,
      currentCategory: categoryLabel,
      currentFile: categoryLabel,
      message: `正在下载：${categoryLabel}（${percent}%）`,
    })
  }

  if (hasDirectory('assets')) {
    await client.downloadDirectory(
      `${remoteBasePath}/assets`,
      extracted.assetsDir,
      (loaded, dirTotal) => {
        reportDownload(loaded, '图片与资源')
        if (dirTotal > 0 && loaded >= dirTotal) {
          completedBytes += dirTotal
        }
      },
    )
  }

  if (hasDirectory('public-assets')) {
    await client.downloadDirectory(
      `${remoteBasePath}/public-assets`,
      extracted.publicAssetsDir,
      (loaded, dirTotal) => {
        reportDownload(loaded, '公共资源')
        if (dirTotal > 0 && loaded >= dirTotal) {
          completedBytes += dirTotal
        }
      },
    )
  }

  if (hasDirectory(LEGACY_LIBRARY_FOLDER_LOGO_DIRECTORY)) {
    const remoteLogoDir = `${remoteBasePath}/${LEGACY_LIBRARY_FOLDER_LOGO_DIRECTORY}`
    const localLogoDir = path.join(extracted.assetsDir, LIBRARY_FOLDER_LOGO_DIRECTORY)
    for (const file of await client.listDirectory(remoteLogoDir)) {
      if (file.type === 'file' && isLibraryFolderLogoFilename(file.basename)) {
        await client.downloadFile(
          `${remoteLogoDir}/${file.basename}`,
          path.join(localLogoDir, file.basename),
          (loaded) => reportDownload(loaded, '品牌图标'),
        )
        completedBytes += file.size
        reportDownload(0, '品牌图标')
      }
    }
  }

  if (hasDirectory('game-saves')) {
    let saveBytes = 0
    await client.downloadDirectory(
      remoteBasePath + '/game-saves',
      extracted.gameSavesDir,
      (loaded) => {
        saveBytes = loaded
        reportDownload(loaded, '游戏存档')
      },
    )
    completedBytes += saveBytes
  }

  if (extracted.dbPath) {
    const dbPath = extracted.dbPath
    let dbBytes = 0
    await client.downloadFile(`${remoteBasePath}/local.db`, dbPath, (loaded, fileTotal) => {
      dbBytes = fileTotal > 0 ? fileTotal : loaded
      reportDownload(loaded, '数据库')
    })
    completedBytes += dbBytes
    reportDownload(0, '数据库')
  }

  if (hasDirectory('settings')) {
    const remoteSettingsDir = `${remoteBasePath}/settings`
    for (const file of await client.listDirectory(remoteSettingsDir)) {
      if (file.type === 'file' && isSafeBackupSettingsFileName(file.basename)) {
        const destPath = path.join(extracted.settingsDir, file.basename)
        await fs.promises.mkdir(path.dirname(destPath), { recursive: true })
        await client.downloadFile(`${remoteSettingsDir}/${file.basename}`, destPath, (loaded) => {
          reportDownload(loaded, '设置文件')
        })
        completedBytes += file.size
        reportDownload(0, '设置文件')
      }
    }
  }
}

async function runCompressedRestore(params: {
  client: SyncClient
  remoteBasePath: string
  remoteArchiveSize: number
  taskId: string
  workDir: string
}) {
  const { client, remoteBasePath, remoteArchiveSize, taskId, workDir } = params
  const localZipPath = path.join(workDir, SYNC_BACKUP_ARCHIVE_FILENAME)
  const extractDir = path.join(workDir, 'extracted')

  let knownArchiveSize = remoteArchiveSize

  await client.downloadFile(
    `${remoteBasePath}/${SYNC_BACKUP_ARCHIVE_FILENAME}`,
    localZipPath,
    (loaded, streamTotal) => {
      const resolvedTotal = streamTotal > 0 ? streamTotal : knownArchiveSize
      if (resolvedTotal > 0) {
        knownArchiveSize = resolvedTotal
      }
      const ratio = resolvedTotal > 0 ? Math.min(1, loaded / resolvedTotal) : 0
      const percent = Math.min(65, Math.round(ratio * 65))
      updateTask(taskId, {
        stage: 'downloading',
        total: resolvedTotal,
        uploaded: loaded,
        transferred: loaded,
        archiveSize: resolvedTotal,
        percent,
        currentCategory: '压缩包',
        currentFile: SYNC_BACKUP_ARCHIVE_FILENAME,
        message: `正在下载压缩包（${percent}%）`,
      })
    },
  )

  if (knownArchiveSize <= 0 && fs.existsSync(localZipPath)) {
    knownArchiveSize = (await fs.promises.stat(localZipPath)).size
  }

  const inspected = await inspectSyncBackupArchive(localZipPath)
  if (!inspected.entryCount) throw new Error('备份压缩包中未找到可恢复的数据文件')

  const extracted = await extractSyncBackupArchive(localZipPath, extractDir, (processed, total) => {
    const ratio = total > 0 ? Math.min(1, processed / total) : 1
    const percent = Math.min(90, 72 + Math.round(ratio * 18))
    updateTask(taskId, {
      stage: 'extracting',
      percent,
      currentCategory: '解压文件',
      currentFile: '解压文件',
      message: `正在解压备份文件（${percent}%）`,
    })
  })

  await queueBackupRestore(extracted)
  updateTask(taskId, {
    total: knownArchiveSize,
    uploaded: knownArchiveSize,
    transferred: knownArchiveSize,
  })
  finishTask(taskId, 'success', '备份已准备就绪，重启 vnweb 后应用')
}

async function runDownload(params: {
  client: SyncClient
  remoteBasePath: string
  remoteEntries: RemoteDirectoryEntry[]
  remoteArchiveSize: number | null
  taskId: string
}) {
  const { client, remoteBasePath, remoteEntries, remoteArchiveSize, taskId } = params
  const workDir = path.join(getTempDir(), `sync-download-${taskId}`)

  try {
    await fs.promises.mkdir(/*turbopackIgnore: true*/ workDir, { recursive: true })
    if (remoteArchiveSize !== null) {
      await runCompressedRestore({
        client,
        remoteBasePath,
        remoteArchiveSize,
        taskId,
        workDir,
      })
      return
    }

    const files = await client.listFilesRecursive(remoteBasePath)
    const totalBytes = files
      .filter((file) => file.relativePath.replace(/^\/+/, '') !== SYNC_BACKUP_META_FILENAME)
      .reduce((sum, file) => sum + file.size, 0)

    updateTask(taskId, {
      stage: 'downloading',
      total: totalBytes,
      uploaded: 0,
      transferred: 0,
      percent: 10,
      message: '正在下载远端文件（10%）',
    })

    const extracted: ExtractedSyncArchive = {
      dbPath: remoteEntries.some((entry) => entry.type === 'file' && entry.basename === 'local.db')
        ? path.join(workDir, 'local.db')
        : null,
      assetsDir: path.join(workDir, 'assets'),
      publicAssetsDir: path.join(workDir, 'public-assets'),
      gameSavesDir: path.join(workDir, 'game-saves'),
      settingsDir: path.join(workDir, 'settings'),
    }
    await restoreLegacyFilesWithProgress({
      remoteBasePath,
      client,
      entries: remoteEntries,
      extracted,
      taskId,
      totalBytes,
    })

    await queueBackupRestore(extracted)
    finishTask(taskId, 'success', '备份已准备就绪，重启 vnweb 后应用')
  } catch (error) {
    console.error('WebDAV download failed:', error)
    finishTask(taskId, 'error', '下载失败', (error as Error).message)
  } finally {
    if (await statIfPresent(workDir)) await removeRestoreDirectory(workDir).catch(console.error)
  }
}

// 启动远端拉取与恢复任务
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { backupName?: unknown }
    const requestedBackupName = typeof body?.backupName === 'string' ? body.backupName.trim() : ''

    if (
      requestedBackupName &&
      (requestedBackupName.includes('..') ||
        requestedBackupName.includes('/') ||
        requestedBackupName.includes('\\'))
    ) {
      return NextResponse.json({ error: '无效的备份名称' }, { status: 400 })
    }

    const client = await getEnabledSyncClient()
    if (!client) {
      return NextResponse.json(
        { error: '同步服务器配置未设置，请先在设置中配置同步服务器' },
        { status: 400 },
      )
    }

    const connected = await client.testConnection()
    if (!connected) {
      return NextResponse.json({ error: '无法连接到同步服务器，请检查配置' }, { status: 400 })
    }

    const syncConfig = await getEnabledSyncConfig()
    const remoteRoot = (syncConfig?.remotePath || '/vnweb-backup').replace(/\/+$/g, '')
    let backupName = requestedBackupName
    if (!backupName) {
      const latest = await resolveLatestRemoteBackup(client, remoteRoot)
      if (!latest) {
        return NextResponse.json({ error: '远端暂无可拉取的备份' }, { status: 404 })
      }
      backupName = latest.backupName
    }

    const remoteBasePath = `${remoteRoot}/${backupName}`
    const remoteEntries = await client.listDirectory(remoteBasePath)
    if (remoteEntries.length === 0) {
      return NextResponse.json({ error: '远端备份目录不存在或为空' }, { status: 404 })
    }

    const metaRaw = await client
      .downloadBuffer(`${remoteBasePath}/${SYNC_BACKUP_META_FILENAME}`)
      .catch(() => null)
    const meta = parseRemoteBackupMeta(metaRaw)
    const archiveEntry = remoteEntries.find(
      (entry) => entry.type === 'file' && entry.basename === SYNC_BACKUP_ARCHIVE_FILENAME,
    )
    const remoteArchiveSize = archiveEntry ? archiveEntry.size || meta?.archiveSize || 0 : null

    const taskId = randomUUID()
    const task = createTask(taskId, remoteArchiveSize ?? 0, meta?.categories ?? [])
    task.type = 'download'
    task.stage = 'preparing'
    task.transferred = 0
    if (remoteArchiveSize) {
      task.archiveSize = remoteArchiveSize
    }
    task.message = '准备拉取远端备份...'

    void runDownload({
      client,
      remoteBasePath,
      remoteEntries,
      remoteArchiveSize,
      taskId,
    })

    return NextResponse.json({
      data: {
        taskId,
        backupName,
      },
    })
  } catch (error) {
    console.error('WebDAV download start failed:', error)
    return NextResponse.json({ error: (error as Error).message || '启动下载失败' }, { status: 500 })
  }
}

// 查询下载恢复进度
export async function GET(req: NextRequest) {
  const taskId = req.nextUrl.searchParams.get('taskId')
  if (!taskId) {
    return NextResponse.json({ error: '缺少 taskId' }, { status: 400 })
  }

  const task = getTask(taskId)
  if (!task) {
    return NextResponse.json({ error: '任务不存在或已过期' }, { status: 404 })
  }

  return NextResponse.json({ data: task })
}
