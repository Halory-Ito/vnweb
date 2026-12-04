import { and, asc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'

import { GameIdMapTable, GameInfoTable, ThirdPartyAccountTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { readSteamApiKey } from '@/lib/server/platform-settings'
import { getSteamAchievements } from '@/lib/server/steam-achievements'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const gameId = Number(id)
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(gameId) || gameId <= 0) {
    return NextResponse.json({ error: '无效的游戏 ID' }, { status: 400 })
  }

  try {
    const gameMappings = await db
      .select({ externalId: GameIdMapTable.externalId })
      .from(GameInfoTable)
      .leftJoin(
        GameIdMapTable,
        and(eq(GameIdMapTable.gameId, GameInfoTable.id), eq(GameIdMapTable.provider, 'steam')),
      )
      .where(eq(GameInfoTable.id, gameId))
      .orderBy(asc(GameIdMapTable.id))

    if (!gameMappings.length) {
      return NextResponse.json({ error: '未找到对应的游戏' }, { status: 404 })
    }

    const appId = gameMappings
      .map(({ externalId }) => (externalId && /^\d+$/.test(externalId) ? Number(externalId) : 0))
      .find((value) => value > 0 && value <= 0xffffffff)
    if (!appId) return NextResponse.json({ data: null })

    const [key, accounts] = await Promise.all([
      readSteamApiKey(),
      db
        .select({ steamId: ThirdPartyAccountTable.accountId })
        .from(ThirdPartyAccountTable)
        .where(eq(ThirdPartyAccountTable.provider, 'steam'))
        .limit(1),
    ])
    const steamId = accounts[0]?.steamId.trim() ?? ''
    const data = await getSteamAchievements(
      appId,
      key.trim(),
      /^\d{17}$/.test(steamId) ? steamId : '',
    )
    return NextResponse.json({ data }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: '加载 Steam 成就失败' }, { status: 500 })
  }
}
