import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  collectBackupSettingsFiles,
  mergeBackupAssetDirectory,
  restoreBackupSettingsDirectory,
} from '@/lib/server/backup-content'
import { readGameSaveBackupConfig as getGameSaveConfig } from '@/lib/server/config-rw'
import { getDbPath } from '@/lib/server/database-config.mjs'
import { migrateLegacyLibraryLogoDirectory } from '@/lib/server/library-folder-logo-files'
import { getAssetsDir, getLegacyPublicAssetsDir, getTempDir } from '@/lib/server/runtime-paths.mjs'
import {
  extractSyncBackupArchive,
  inspectSyncBackupArchive,
  type InspectedSyncArchive,
} from '@/lib/server/sync-backup-archive'

function getLocalBackupDir() {
  return path.join(os.homedir(), 'Documents', 'VnBackups')
}

async function backupTargetedSubEntries(
  localRootDir: string,
  backupSubRootDir: string,
  subEntries: string[],
) {
  if (!fs.existsSync(localRootDir)) return
  for (const name of subEntries) {
    const srcPath = path.join(localRootDir, name)
    if (!fs.existsSync(srcPath)) continue
    const destPath = path.join(backupSubRootDir, name)
    await fs.promises.mkdir(path.dirname(destPath), { recursive: true })
    await fs.promises.cp(srcPath, destPath, { recursive: true })
  }
}

async function backupLocalFilesBeforeImport(timestamp: string, inspected: InspectedSyncArchive) {
  const backupDir = path.join(getLocalBackupDir(), `local-restore-before-${timestamp}`)
  await fs.promises.mkdir(backupDir, { recursive: true })

  if (inspected.hasGameSaves) {
    const gameSaveConfig = await getGameSaveConfig()
    if (gameSaveConfig.enabled && gameSaveConfig.directory) {
      const saveDir = gameSaveConfig.directory.trim()
      if (saveDir && fs.existsSync(saveDir)) {
        await fs.promises.cp(saveDir, path.join(backupDir, 'game-saves'), { recursive: true })
      }
    }
  }

  if (inspected.hasLocalDb) {
    const dbPath = getDbPath()
    if (fs.existsSync(dbPath)) {
      await fs.promises.copyFile(dbPath, path.join(backupDir, 'local.db'))
    }
  }

  if (inspected.hasAssets) {
    await backupTargetedSubEntries(
      getAssetsDir(),
      path.join(backupDir, 'assets'),
      inspected.assetSubEntries,
    )
  }

  if (inspected.hasPublicAssets) {
    await backupTargetedSubEntries(
      getLegacyPublicAssetsDir(),
      path.join(backupDir, 'public-assets'),
      inspected.publicAssetSubEntries,
    )
  }

  if (inspected.hasSettings) {
    const settingsFiles = await collectBackupSettingsFiles()
    for (const file of settingsFiles) {
      const destPath = path.join(backupDir, ...file.archivePath.split('/'))
      await fs.promises.mkdir(path.dirname(destPath), { recursive: true })
      await fs.promises.copyFile(file.localPath, destPath)
    }
  }

  return backupDir
}

export async function POST(req: NextRequest) {
  const workDir = path.join(getTempDir(), `local-import-${randomUUID()}`)
  try {
    const formData = await req.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: '未检测到上传文件' }, { status: 400 })
    }

    if (!file.name.toLowerCase().endsWith('.zip')) {
      return NextResponse.json({ error: '仅支持 ZIP 格式的备份文件' }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    await fs.promises.mkdir(workDir, { recursive: true })
    const localZipPath = path.join(workDir, 'backup.zip')
    const extractDir = path.join(workDir, 'extracted')
    await fs.promises.writeFile(localZipPath, buffer)

    const inspected = await inspectSyncBackupArchive(localZipPath)
    if (inspected.entryCount === 0) {
      return NextResponse.json({ error: '备份压缩包中未找到可恢复的数据文件' }, { status: 400 })
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const backupDir = await backupLocalFilesBeforeImport(timestamp, inspected)
    const extracted = await extractSyncBackupArchive(localZipPath, extractDir)

    if (inspected.hasAssets) {
      await mergeBackupAssetDirectory(extracted.assetsDir, getAssetsDir())
      await migrateLegacyLibraryLogoDirectory()
    }
    if (inspected.hasPublicAssets) {
      await mergeBackupAssetDirectory(extracted.publicAssetsDir, getLegacyPublicAssetsDir())
    }
    if (inspected.hasGameSaves && fs.existsSync(/*turbopackIgnore: true*/ extracted.gameSavesDir)) {
      const gameSaveConfig = await getGameSaveConfig()
      if (gameSaveConfig.enabled && gameSaveConfig.directory) {
        const saveDir = gameSaveConfig.directory.trim()
        if (saveDir) {
          await fs.promises.mkdir(saveDir, { recursive: true })
          await fs.promises.cp(extracted.gameSavesDir, saveDir, { recursive: true, force: true })
        }
      }
    }
    if (
      inspected.hasLocalDb &&
      extracted.dbPath &&
      fs.existsSync(/*turbopackIgnore: true*/ extracted.dbPath)
    ) {
      const dbPath = getDbPath()
      await fs.promises.mkdir(path.dirname(dbPath), { recursive: true })
      await fs.promises.copyFile(extracted.dbPath, dbPath)
    }
    if (inspected.hasSettings) {
      await restoreBackupSettingsDirectory(extracted.settingsDir)
    }

    return NextResponse.json({
      success: true,
      message: '备份导入成功',
      backupDir,
    })
  } catch (error) {
    console.error('Import backup failed:', error)
    return NextResponse.json({ error: (error as Error).message || '导入备份失败' }, { status: 500 })
  } finally {
    await fs.promises.rm(workDir, { recursive: true, force: true }).catch(() => {})
  }
}
