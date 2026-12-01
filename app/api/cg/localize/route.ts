import dayjs from 'dayjs'
import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { CGTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { downloadRemoteCgToLocal } from '@/lib/server/cg-storage'

const isRemoteUrl = (value: string) => /^https?:\/\//i.test(value)

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json().catch(() => ({}))) as { gameId?: unknown }
    const gameId = Number(payload.gameId)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: '无效的游戏 ID' }, { status: 400 })
    }

    const rows = await db
      .select({
        id: CGTable.id,
        url: CGTable.url,
        width: CGTable.width,
        height: CGTable.height,
      })
      .from(CGTable)
      .where(eq(CGTable.gameId, gameId))

    if (!rows.length) {
      return NextResponse.json({
        data: { total: 0, localized: 0, skipped: 0, failed: 0 },
      })
    }

    let localized = 0
    let skipped = 0
    let failed = 0

    for (const row of rows) {
      const url = (row.url || '').trim()
      if (!url || !isRemoteUrl(url)) {
        skipped += 1
        continue
      }

      try {
        const saved = await downloadRemoteCgToLocal(gameId, url)
        await db
          .update(CGTable)
          .set({
            url: saved.url,
            thumbnail: '',
            width: saved.width ?? row.width,
            height: saved.height ?? row.height,
            fileSize: saved.fileSize,
            updatedAt: dayjs().toISOString(),
          })
          .where(eq(CGTable.id, row.id))
        localized += 1
      } catch (error) {
        console.error(`Failed to localize CG ${row.id}:`, error)
        failed += 1
      }
    }

    return NextResponse.json({
      data: {
        total: rows.length,
        localized,
        skipped,
        failed,
      },
    })
  } catch (error) {
    console.error('Localize game CGs failed:', error)
    return NextResponse.json({ error: '本地化 CG 图片失败' }, { status: 500 })
  }
}
