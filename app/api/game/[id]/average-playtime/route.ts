import { asc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'

import { GameIdMapTable, GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getGameAveragePlaytimes } from '@/lib/server/game-average-playtime'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const gameId = Number(id)
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(gameId) || gameId <= 0) {
    return NextResponse.json({ error: '无效的游戏 ID' }, { status: 400 })
  }

  try {
    const gameRows = await db
      .select({
        id: GameInfoTable.id,
        name: GameInfoTable.name,
        nameCn: GameInfoTable.nameCn,
        ailases: GameInfoTable.ailases,
      })
      .from(GameInfoTable)
      .where(eq(GameInfoTable.id, gameId))
      .limit(1)

    const game = gameRows[0]
    if (!game) {
      return NextResponse.json({ error: '未找到对应的游戏' }, { status: 404 })
    }

    const mappings = await db
      .select({
        provider: GameIdMapTable.provider,
        externalId: GameIdMapTable.externalId,
      })
      .from(GameIdMapTable)
      .where(eq(GameIdMapTable.gameId, gameId))
      .orderBy(asc(GameIdMapTable.id))

    const aliases = (game.ailases || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)

    const items = await getGameAveragePlaytimes(mappings, {
      name: game.name,
      nameCn: game.nameCn,
      aliases,
    })
    return NextResponse.json({ data: { items } })
  } catch (error) {
    console.error('Get game average playtime failed:', error)
    return NextResponse.json({ error: '获取平均时长失败' }, { status: 500 })
  }
}
