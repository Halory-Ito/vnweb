import dayjs from 'dayjs'
import { eq, sql, count } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { GameInfoTable, GamePlayTable, GameRecordTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { localRecordDay } from '@/lib/server/record-range'

export async function GET(req: NextRequest) {
  try {
    const includeNsfw = req.nextUrl.searchParams.get('includeNsfw') !== 'false'
    // 旧库有时会有重复的游玩配置，和游戏卡片一样每款游戏只取最后一条。
    const lastPlay = sql<number>`(select max(p.id) from game_play p where p.gameId=${GameInfoTable.id})`
    const [games, days] = await Promise.all([
      db
        .select({
          gameCount: count(),
          completedCount:
            sql<number>`coalesce(sum(case when ${GamePlayTable.status} in (3,4) then 1 else 0 end),0)`.mapWith(
              Number,
            ),
          totalPlayTime:
            sql<number>`coalesce(sum(max(0,coalesce(${GamePlayTable.totalPlayTime},0))),0)`.mapWith(
              Number,
            ),
        })
        .from(GameInfoTable)
        .leftJoin(GamePlayTable, eq(GamePlayTable.id, lastPlay))
        .where(includeNsfw ? undefined : eq(GameInfoTable.nsfw, 0)),
      db
        .select({
          date: localRecordDay,
          seconds: sql<number>`sum(max(0,coalesce(${GameRecordTable.playTime},0)))`.mapWith(Number),
        })
        .from(GameRecordTable)
        .groupBy(localRecordDay),
    ])
    return NextResponse.json({
      data: {
        ...games[0],
        today: dayjs().format('YYYY-MM-DD'),
        days: days.filter((row) => row.date),
      },
    })
  } catch (error) {
    console.error('Dashboard stats failed', error)
    return NextResponse.json({ error: '读取首页统计失败' }, { status: 500 })
  }
}
