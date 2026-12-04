import { NextRequest, NextResponse } from 'next/server'
import os from 'node:os'
import path from 'node:path'

import {
  BackupRestorePendingError,
  queueBackupRestore,
  statIfPresent,
} from '@/lib/server/backup-restore-queue'

export async function POST(req: NextRequest) {
  try {
    const backupId = req.nextUrl.searchParams.get('id')
    if (!backupId || !/^vnweb-backup-[\dTZ-]+$/.test(backupId)) {
      return NextResponse.json({ error: '无效的备份 ID' }, { status: 400 })
    }

    const backupPath = path.join(os.homedir(), 'Documents', 'VnBackups', backupId)
    if (!(await statIfPresent(backupPath))?.isDirectory()) {
      return NextResponse.json({ error: '备份不存在' }, { status: 404 })
    }

    const dbPath = path.join(backupPath, 'database', 'local.db')
    await queueBackupRestore({
      dbPath: (await statIfPresent(dbPath)) ? dbPath : null,
      assetsDir: path.join(backupPath, 'assets'),
      publicAssetsDir: path.join(backupPath, 'public-assets'),
      gameSavesDir: path.join(backupPath, 'game-saves'),
      settingsDir: path.join(backupPath, 'settings'),
    })

    return NextResponse.json(
      {
        data: {
          success: true,
          restartRequired: true,
          message: '备份已准备就绪，重启 vnweb 后应用',
        },
      },
      { status: 202 },
    )
  } catch (error) {
    if (error instanceof BackupRestorePendingError) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    console.error('Restore local backup failed:', error)
    return NextResponse.json({ error: (error as Error).message || '恢复备份失败' }, { status: 500 })
  }
}
