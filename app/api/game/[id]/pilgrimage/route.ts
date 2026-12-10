import { asc, eq } from 'drizzle-orm'
import { NextResponse, type NextRequest } from 'next/server'

import { GameIdMapTable, GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getBangumiSubjectIds } from '@/lib/external-source-ids'
import { getAnitabiPoints } from '@/lib/server/anitabi'

import type { GamePilgrimageResult } from '@/types/game'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const gameId = Number(id)
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(gameId) || gameId <= 0) {
    return NextResponse.json({ error: '无效的游戏 ID' }, { status: 400 })
  }

  try {
    const mappings = await db
      .select({ provider: GameIdMapTable.provider, externalId: GameIdMapTable.externalId })
      .from(GameInfoTable)
      .leftJoin(GameIdMapTable, eq(GameIdMapTable.gameId, GameInfoTable.id))
      .where(eq(GameInfoTable.id, gameId))
      .orderBy(asc(GameIdMapTable.id))

    if (!mappings.length) {
      return NextResponse.json({ error: '未找到对应的游戏' }, { status: 404 })
    }

    const bangumiIds = getBangumiSubjectIds(mappings)
    const requestedId = request.nextUrl.searchParams.get('bangumiId')
    const bangumiId = requestedId === null ? (bangumiIds[0] ?? null) : Number(requestedId)
    if (
      requestedId !== null &&
      (!/^\d+$/.test(requestedId) || !bangumiIds.includes(Number(requestedId)))
    ) {
      return NextResponse.json({ error: '该游戏未关联此 Bangumi 条目' }, { status: 400 })
    }

    const points = bangumiId === null ? [] : await getAnitabiPoints(bangumiId, request.signal)
    return NextResponse.json({ data: { bangumiId, points } satisfies GamePilgrimageResult })
  } catch (error) {
    if (!request.signal.aborted) console.error('Get game pilgrimage failed:', error)
    return NextResponse.json({ error: '获取巡礼地点失败' }, { status: 502 })
  }
}
