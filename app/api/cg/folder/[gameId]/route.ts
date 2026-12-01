import { asc, desc, eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { CGTable, GameIdMapTable, GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { normalizeCgRecord } from '@/lib/server/cg-storage'

export async function GET(_req: NextRequest, context: { params: Promise<{ gameId: string }> }) {
  try {
    const { gameId: gameIdParam } = await context.params
    const gameId = Number(gameIdParam)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: '无效的游戏 ID' }, { status: 400 })
    }

    const gameRows = await db
      .select({
        id: GameInfoTable.id,
        name: GameInfoTable.name,
        nameCn: GameInfoTable.nameCn,
        cover: GameInfoTable.cover,
        bg: GameInfoTable.bg,
        nsfw: GameInfoTable.nsfw,
      })
      .from(GameInfoTable)
      .where(eq(GameInfoTable.id, gameId))
      .limit(1)

    const game = gameRows[0]
    if (!game) {
      return NextResponse.json({ error: '未找到对应的游戏' }, { status: 404 })
    }

    const [bindings, cgRows] = await Promise.all([
      db
        .select({
          provider: GameIdMapTable.provider,
          externalId: GameIdMapTable.externalId,
        })
        .from(GameIdMapTable)
        .where(eq(GameIdMapTable.gameId, gameId)),
      db
        .select()
        .from(CGTable)
        .where(eq(CGTable.gameId, gameId))
        .orderBy(asc(CGTable.sortOrder), desc(CGTable.id)),
    ])

    return NextResponse.json({
      data: {
        game: {
          id: game.id,
          name: game.name,
          nameCn: game.nameCn,
          cover: game.cover ?? '',
          bg: game.bg ?? '',
          nsfw: Boolean(game.nsfw),
          bindings,
        },
        cgs: cgRows.map(normalizeCgRecord),
      },
    })
  } catch (error) {
    console.error('Fetch CG folder detail failed:', error)
    return NextResponse.json({ error: '获取游戏 CG 详情失败' }, { status: 500 })
  }
}
