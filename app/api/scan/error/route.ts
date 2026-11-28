import { desc, eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { ScanErrorTable, ScannerTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { isSubPathInsideRoot, normalizePathForCompare } from '@/lib/server/scan-fs'

const getScanErrors = async () => {
  try {
    const [rows, scanners] = await Promise.all([
      db
        .select({
          id: ScanErrorTable.id,
          directory: ScanErrorTable.directory,
          error: ScanErrorTable.error,
          status: ScanErrorTable.status,
          createdAt: ScanErrorTable.createdAt,
          updatedAt: ScanErrorTable.updatedAt,
        })
        .from(ScanErrorTable)
        .where(eq(ScanErrorTable.status, 0))
        .orderBy(desc(ScanErrorTable.id)),
      db
        .select({
          id: ScannerTable.id,
          directory: ScannerTable.directory,
        })
        .from(ScannerTable),
    ])

    const normalizedScanners = scanners.map((scanner) => ({
      id: scanner.id,
      directory: scanner.directory,
      normDir: normalizePathForCompare(scanner.directory),
    }))

    const data = rows.map((row) => {
      let bestMatch: { id: number; directory: string; normLength: number } | null = null
      for (const scanner of normalizedScanners) {
        if (!isSubPathInsideRoot(scanner.directory, row.directory)) {
          continue
        }
        if (!bestMatch || scanner.normDir.length > bestMatch.normLength) {
          bestMatch = {
            id: scanner.id,
            directory: scanner.directory,
            normLength: scanner.normDir.length,
          }
        }
      }

      return {
        ...row,
        scannerId: bestMatch?.id ?? null,
        scannerDirectory: bestMatch?.directory ?? null,
      }
    })

    return NextResponse.json({ data })
  } catch (error) {
    console.error('Get scan errors failed:', error)
    return NextResponse.json({ error: '获取扫描失败列表失败' }, { status: 500 })
  }
}

const deleteScanErrors = async (req: NextRequest) => {
  try {
    const rawId = req.nextUrl.searchParams.get('id')
    if (rawId !== null) {
      const errorId = Number(rawId)
      if (!Number.isInteger(errorId) || errorId <= 0) {
        return NextResponse.json({ error: '无效的错误记录 ID' }, { status: 400 })
      }
      await db.delete(ScanErrorTable).where(eq(ScanErrorTable.id, errorId))
      return NextResponse.json({ data: { deleted: true } })
    }

    await db.delete(ScanErrorTable)
    return NextResponse.json({ data: { deleted: true } })
  } catch (error) {
    console.error('Delete scan errors failed:', error)
    return NextResponse.json({ error: '清理失败记录失败' }, { status: 500 })
  }
}

export { getScanErrors as GET, deleteScanErrors as DELETE }
