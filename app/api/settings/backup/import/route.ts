import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

import {
  BackupRestorePendingError,
  getBackupRestoreStatus,
  queueBackupRestore,
  removeRestoreDirectory,
} from '@/lib/server/backup-restore-queue'
import { getTempDir } from '@/lib/server/runtime-paths.mjs'
import {
  extractSyncBackupArchive,
  inspectSyncBackupArchive,
} from '@/lib/server/sync-backup-archive'

export async function GET() {
  return NextResponse.json({ data: await getBackupRestoreStatus() })
}

export async function POST(req: NextRequest) {
  const workDir = path.join(getTempDir(), 'local-import-' + randomUUID())
  let hasWorkDir = false
  try {
    const formData = await req.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: '未检测到上传文件' }, { status: 400 })
    }
    if (!file.name.toLowerCase().endsWith('.zip')) {
      return NextResponse.json({ error: '仅支持 ZIP 格式的备份文件' }, { status: 400 })
    }

    await fs.mkdir(/*turbopackIgnore: true*/ workDir, { recursive: true })
    hasWorkDir = true
    const localZipPath = path.join(workDir, 'backup.zip')
    await fs.writeFile(
      /*turbopackIgnore: true*/ localZipPath,
      Buffer.from(await file.arrayBuffer()),
    )

    const inspected = await inspectSyncBackupArchive(localZipPath)
    if (inspected.entryCount === 0) {
      return NextResponse.json({ error: '备份压缩包中未找到可恢复的数据文件' }, { status: 400 })
    }

    const extracted = await extractSyncBackupArchive(localZipPath, path.join(workDir, 'extracted'))
    await queueBackupRestore(extracted)
    return NextResponse.json(
      {
        success: true,
        restartRequired: true,
        message: '备份已准备就绪，重启 vnweb 后应用',
      },
      { status: 202 },
    )
  } catch (error) {
    if (error instanceof BackupRestorePendingError) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    console.error('Import backup failed:', error)
    return NextResponse.json({ error: (error as Error).message || '导入备份失败' }, { status: 500 })
  } finally {
    if (hasWorkDir) await removeRestoreDirectory(workDir).catch(console.error)
  }
}
