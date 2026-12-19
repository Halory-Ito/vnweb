import dayjs from 'dayjs'
import { and, eq, gt, inArray, sql } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import {
  CharacterTable as c,
  GameInfoTable as g,
  GameMemoryTable as m,
  GameRecordTable as r,
} from '@/db/schema'
import { db } from '@/lib/drizzle'
import { localRecordDay } from '@/lib/server/record-range'

export async function POST(req: NextRequest) {
  try {
    const { ids } = await req.json()
    if (!Array.isArray(ids) || !ids.every(Number.isSafeInteger))
      return NextResponse.json({ error: '无效的角色编号' }, { status: 400 })
    const today = dayjs()
    const visible =
      req.nextUrl.searchParams.get('includeNsfw') === 'true' ? undefined : eq(g.nsfw, 0)
    const game = { gameId: g.id, title: sql<string>`coalesce(nullif(${g.nameCn},''),${g.name})` }
    const [birthdays, plays, memories] = await Promise.all([
      db
        .select({ ...game, id: c.id, name: c.name, month: c.birthdayMonth, day: c.birthdayDay })
        .from(c)
        .innerJoin(g, eq(c.gameId, g.id))
        .where(and(visible, inArray(c.id, ids))),
      db
        .select({
          ...game,
          date: localRecordDay,
          seconds: sql<number>`sum(${r.playTime})`.mapWith(Number),
        })
        .from(r)
        .innerJoin(g, eq(r.gameId, g.id))
        .where(
          and(
            visible,
            gt(r.playTime, 0),
            sql`${localRecordDay} like ${'%' + today.format('-MM-DD')} and ${localRecordDay} < ${today.format('YYYY-MM-DD')}`,
          ),
        )
        .groupBy(g.id, localRecordDay),
      db
        .select({ ...game, id: m.id, name: m.title, created: m.createdAt })
        .from(m)
        .innerJoin(g, eq(m.gameId, g.id))
        .where(visible),
    ])
    // 旧版回忆使用 RFC 2822 时间，SQLite date() 无法直接解析。
    const past = memories.flatMap(({ created, ...item }) => {
      const date = dayjs(created)
      return date.year() < today.year() && date.format('MM-DD') === today.format('MM-DD')
        ? [{ ...item, date: date.format('YYYY-MM-DD') }]
        : []
    })
    return NextResponse.json({ data: { birthdays, plays, memories: past } })
  } catch (error) {
    console.error('Anniversaries failed', error)
    return NextResponse.json({ error: '读取今日记录失败' }, { status: 500 })
  }
}
