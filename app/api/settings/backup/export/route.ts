import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

import {
  collectBackupSettingsFiles,
  collectSelectedBackupAssets,
} from '@/lib/server/backup-content'
import {
  readBackupContentConfig,
  readGameSaveBackupConfig as getGameSaveConfig,
} from '@/lib/server/config-rw'
import { getDbPath } from '@/lib/server/database-config.mjs'
import { getTempDir } from '@/lib/server/runtime-paths.mjs'
import { createSyncBackupArchive } from '@/lib/server/sync-backup-archive'
import { measurePathStats } from '@/lib/server/sync-backup-summary'

export async function POST(_req: NextRequest) {
  const workDir = path.join(getTempDir(), `local-export-${randomUUID()}`)
  try {
    const options = await readBackupContentConfig()

    const dbPath = getDbPath()
    if (!fs.existsSync(dbPath)) {
      return NextResponse.json({ error: '数据库文件不存在，无法导出' }, { status: 400 })
    }

    const gameSaveConfig = await getGameSaveConfig()
    const gameSaveDir =
      gameSaveConfig.enabled && gameSaveConfig.directory ? gameSaveConfig.directory.trim() : ''
    if (
      options.gameSaves &&
      gameSaveConfig.enabled &&
      (!gameSaveDir || !fs.existsSync(gameSaveDir))
    ) {
      return NextResponse.json(
        { error: '游戏存档目录未设置或不存在，请先在设置中配置游戏存档或取消勾选游戏存档' },
        { status: 400 },
      )
    }
    const shouldExportGameSaves = Boolean(
      options.gameSaves && gameSaveConfig.enabled && gameSaveDir && fs.existsSync(gameSaveDir),
    )

    const [assetFiles, settingsFiles] = await Promise.all([
      collectSelectedBackupAssets(options),
      collectBackupSettingsFiles(),
    ])

    const dbSize = (await fs.promises.stat(dbPath)).size
    const gameSaveStats = shouldExportGameSaves
      ? await measurePathStats(gameSaveDir)
      : { size: 0, fileCount: 0 }
    const assetsTotalSize = assetFiles.reduce((sum, file) => sum + file.size, 0)
    const settingsTotalSize = settingsFiles.reduce((sum, file) => sum + file.size, 0)
    const totalSize = dbSize + settingsTotalSize + gameSaveStats.size + assetsTotalSize

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const fileName = `vnweb-backup-${timestamp}.zip`
    const outputPath = path.join(workDir, fileName)

    await createSyncBackupArchive({
      dbPath,
      assetFiles,
      settingsFiles,
      gameSaveDir: shouldExportGameSaves ? gameSaveDir : null,
      options,
      outputPath,
      uncompressedTotalSize: totalSize,
    })

    const result = await fs.promises.readFile(outputPath)

    return new NextResponse(result, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    })
  } catch (error) {
    console.error('Export backup failed:', error)
    return NextResponse.json({ error: (error as Error).message || '导出备份失败' }, { status: 500 })
  } finally {
    await fs.promises.rm(workDir, { recursive: true, force: true }).catch(() => {})
  }
}
