import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { ScannerTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { abortRunningScan } from '@/lib/server/scan-runtime'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const scannerId = Number(id)

    if (!Number.isInteger(scannerId) || scannerId <= 0) {
      return NextResponse.json({ error: '无效的扫描器 ID' }, { status: 400 })
    }

    const scanner = await db
      .select({ id: ScannerTable.id })
      .from(ScannerTable)
      .where(eq(ScannerTable.id, scannerId))
      .limit(1)

    if (!scanner[0]) {
      return NextResponse.json({ error: '扫描器不存在' }, { status: 404 })
    }

    const stopped = abortRunningScan(scannerId)

    return NextResponse.json({
      data: {
        success: true,
        stopped,
        message: stopped ? '扫描已中断' : '当前没有运行中的扫描任务',
      },
    })
  } catch (error) {
    console.error('Stop scan failed:', error)
    return NextResponse.json({ error: (error as Error).message || '中断扫描失败' }, { status: 500 })
  }
}
