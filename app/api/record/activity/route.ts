import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { GameInfoTable, GamePlayTable, GameRecordTable, GameStatusEventTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { ensureDatabaseMigrated } from '@/lib/server/database-migrate'

import type { RecordActivity } from '@/types'

export async function GET(request: NextRequest) {
  try {
    await ensureDatabaseMigrated()
    const hideNsfw = request.nextUrl.searchParams.get('includeNsfw') !== 'true'
    const gameFilter = hideNsfw ? eq(GameInfoTable.nsfw, 0) : undefined
    const [gameRows, sessions, statusChanges, plays] = await Promise.all([
      db
        .select({
          gameId: GameInfoTable.id,
          name: GameInfoTable.name,
          nameCn: GameInfoTable.nameCn,
          cover: GameInfoTable.cover,
          bg: GameInfoTable.bg,
          addedAt: GameInfoTable.createdAt,
        })
        .from(GameInfoTable)
        .where(gameFilter),
      db
        .select({
          id: GameRecordTable.id,
          gameId: GameRecordTable.gameId,
          playDate: GameRecordTable.playDate,
          endedAt: GameRecordTable.endedAt,
          durationSeconds: GameRecordTable.playTime,
        })
        .from(GameRecordTable)
        .innerJoin(GameInfoTable, eq(GameInfoTable.id, GameRecordTable.gameId))
        .where(gameFilter),
      db
        .select({
          id: GameStatusEventTable.id,
          gameId: GameStatusEventTable.gameId,
          changedAt: GameStatusEventTable.changedAt,
          previousStatus: GameStatusEventTable.previousStatus,
          status: GameStatusEventTable.status,
          previousName: GameStatusEventTable.previousName,
          statusName: GameStatusEventTable.statusName,
        })
        .from(GameStatusEventTable)
        .innerJoin(GameInfoTable, eq(GameInfoTable.id, GameStatusEventTable.gameId))
        .where(gameFilter),
      db
        .select({ gameId: GamePlayTable.gameId, status: GamePlayTable.status })
        .from(GamePlayTable)
        .orderBy(GamePlayTable.id),
    ])

    const statusByGame = new Map<number, number | null>()
    for (const { gameId, status } of plays) {
      if (!statusByGame.has(gameId)) statusByGame.set(gameId, status)
    }
    const games: RecordActivity['games'] = {}
    const additions: RecordActivity['additions'] = []
    for (const { gameId, name, nameCn, cover, bg, addedAt } of gameRows) {
      games[gameId] = {
        title: nameCn || name || `游戏 ${gameId}`,
        originalTitle: name,
        cover: cover ?? '',
        bg: bg ?? '',
        status: statusByGame.get(gameId) ?? null,
      }
      if (addedAt) additions.push({ gameId, addedAt })
    }

    const data: RecordActivity = {
      games,
      sessions,
      statusChanges,
      additions,
    }
    return NextResponse.json({ data })
  } catch (error) {
    console.error('Get record activity failed:', error)
    return NextResponse.json({ error: '时间线加载失败' }, { status: 500 })
  }
}
