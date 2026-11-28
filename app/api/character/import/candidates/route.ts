import { desc, eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { CharacterTable, GameIdMapTable, GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'

import type { CharacterImportCandidate } from '@/types/character'

export async function GET(req: NextRequest) {
  try {
    const includeNsfw =
      (req.nextUrl.searchParams.get('includeNsfw') || 'true').trim().toLowerCase() !== 'false'

    const baseGameQuery = db
      .select({
        id: GameInfoTable.id,
        name: GameInfoTable.name,
        nameCn: GameInfoTable.nameCn,
        cover: GameInfoTable.cover,
      })
      .from(GameInfoTable)

    const games = includeNsfw
      ? await baseGameQuery.orderBy(desc(GameInfoTable.id))
      : await baseGameQuery.where(eq(GameInfoTable.nsfw, 0)).orderBy(desc(GameInfoTable.id))

    const [characterRows, idMapRows] = await Promise.all([
      db.select({ gameId: CharacterTable.gameId }).from(CharacterTable),
      db
        .select({
          gameId: GameIdMapTable.gameId,
          provider: GameIdMapTable.provider,
          externalId: GameIdMapTable.externalId,
        })
        .from(GameIdMapTable),
    ])

    const countByGameId = new Map<number, number>()
    for (const row of characterRows) {
      countByGameId.set(row.gameId, (countByGameId.get(row.gameId) ?? 0) + 1)
    }

    const bindingsByGameId = new Map<number, Record<string, string>>()
    for (const row of idMapRows) {
      const providerKey = row.provider.trim().toLowerCase()
      const externalId = row.externalId.trim()
      if (!providerKey || !externalId) {
        continue
      }
      const existing = bindingsByGameId.get(row.gameId) ?? {}
      if (!existing[providerKey]) {
        existing[providerKey] = externalId
      }
      bindingsByGameId.set(row.gameId, existing)
    }

    const items: CharacterImportCandidate[] = games.map((game) => ({
      gameId: game.id,
      gameName: game.name,
      gameNameCn: game.nameCn,
      gameCover: game.cover ?? '',
      characterCount: countByGameId.get(game.id) ?? 0,
      bindings: bindingsByGameId.get(game.id) ?? {},
    }))

    return NextResponse.json({ data: { items } })
  } catch (error) {
    console.error('Fetch character import candidates failed:', error)
    return NextResponse.json({ error: '获取可导入游戏列表失败' }, { status: 500 })
  }
}
