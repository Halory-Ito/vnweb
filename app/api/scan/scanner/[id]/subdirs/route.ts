import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { ScannerTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import {
  collectScanCandidates,
  isAccessibleDirectory,
  mergeExcludePatterns,
  readScanFolder,
} from '@/lib/server/scan-fs'
import { readScanSettings } from '@/lib/server/scan-settings'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const scannerId = Number(id)

    if (!Number.isInteger(scannerId) || scannerId <= 0) {
      return NextResponse.json({ error: '无效的扫描器 ID' }, { status: 400 })
    }

    const scanner = await db
      .select({
        directory: ScannerTable.directory,
        scanMode: ScannerTable.scanMode,
        excludeDirs: ScannerTable.excludeDirs,
      })
      .from(ScannerTable)
      .where(eq(ScannerTable.id, scannerId))
      .limit(1)

    if (!scanner[0]) {
      return NextResponse.json({ error: '扫描器不存在' }, { status: 404 })
    }

    const { directory, scanMode, excludeDirs } = scanner[0]

    if (!(await isAccessibleDirectory(directory))) {
      return NextResponse.json({ error: '扫描目录不存在或无法访问' }, { status: 400 })
    }

    const globalSettings = await readScanSettings()
    const excludes = mergeExcludePatterns(excludeDirs, globalSettings.excludePaths)
    const folder = _req.nextUrl.searchParams.get('folder')
    if (folder !== null) {
      const result = await readScanFolder(directory, folder, excludes).catch(() => null)
      if (!result)
        return NextResponse.json({ error: '目录已失效、被排除或无法访问' }, { status: 404 })
      return NextResponse.json({ data: { ...result, scanMode: scanMode ?? 0 } })
    }
    const candidates = await collectScanCandidates(directory, scanMode ?? 0, excludes)

    return NextResponse.json({
      data: {
        directory,
        scanMode: scanMode ?? 0,
        subdirs: candidates.map((item) => ({
          name: item.name,
          path: item.dirPath,
          hasExe: Boolean(item.exePath),
        })),
      },
    })
  } catch (error) {
    console.error('Get subdirs failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '获取子目录列表失败' },
      { status: 500 },
    )
  }
}
