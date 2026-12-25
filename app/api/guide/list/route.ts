import { and, count, eq, exists, like, or, sql } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import {
  GameGuideTable,
  GameInfoTable,
  GuideEndingTable,
  GuideRouteTable,
  GuideStepTable,
} from '@/db/schema'
import { db } from '@/lib/drizzle'

const querySchema = z.object({
  keyword: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
})

function keywordPattern(keyword: string) {
  return `%${keyword}%`
}

function guideKeywordFilter(keyword: string) {
  const pattern = keywordPattern(keyword)
  return or(
    like(GameGuideTable.name, pattern),
    like(GameInfoTable.name, pattern),
    like(GameInfoTable.nameCn, pattern),
    like(GameInfoTable.ailases, pattern),
    exists(
      db
        .select({ id: GuideRouteTable.id })
        .from(GuideRouteTable)
        .where(
          and(eq(GuideRouteTable.guideId, GameGuideTable.id), like(GuideRouteTable.name, pattern)),
        ),
    ),
    exists(
      db
        .select({ id: GuideEndingTable.id })
        .from(GuideEndingTable)
        .innerJoin(GuideRouteTable, eq(GuideEndingTable.routeId, GuideRouteTable.id))
        .where(
          and(eq(GuideRouteTable.guideId, GameGuideTable.id), like(GuideEndingTable.name, pattern)),
        ),
    ),
    exists(
      db
        .select({ id: GuideStepTable.id })
        .from(GuideStepTable)
        .innerJoin(GuideEndingTable, eq(GuideStepTable.endingId, GuideEndingTable.id))
        .innerJoin(GuideRouteTable, eq(GuideEndingTable.routeId, GuideRouteTable.id))
        .where(
          and(
            eq(GuideRouteTable.guideId, GameGuideTable.id),
            like(GuideStepTable.content, pattern),
          ),
        ),
    ),
  )
}

async function readGuideRows(keyword: string, page?: number, pageSize?: number) {
  const whereClause = keyword ? guideKeywordFilter(keyword) : undefined
  const query = db
    .select({
      id: GameGuideTable.id,
      gameId: GameGuideTable.gameId,
      name: GameGuideTable.name,
      cover: GameGuideTable.cover,
      totalSteps: count(GuideStepTable.id),
      completedSteps:
        sql<number>`sum(case when ${GuideStepTable.finished} then 1 else 0 end)`.mapWith(Number),
    })
    .from(GameGuideTable)
    .leftJoin(GameInfoTable, eq(GameGuideTable.gameId, GameInfoTable.id))
    .leftJoin(GuideRouteTable, eq(GuideRouteTable.guideId, GameGuideTable.id))
    .leftJoin(GuideEndingTable, eq(GuideEndingTable.routeId, GuideRouteTable.id))
    .leftJoin(GuideStepTable, eq(GuideStepTable.endingId, GuideEndingTable.id))
    .where(whereClause)
    .groupBy(GameGuideTable.id)
    .orderBy(GameGuideTable.id)

  const rows =
    page && pageSize ? await query.limit(pageSize).offset((page - 1) * pageSize) : await query

  return rows.map((row) => ({
    ...row,
    percentage: row.totalSteps ? Math.round((100 * row.completedSteps) / row.totalSteps) : 0,
  }))
}

async function countGuides(keyword: string) {
  const whereClause = keyword ? guideKeywordFilter(keyword) : undefined
  const [row] = await db
    .select({ total: count() })
    .from(GameGuideTable)
    .leftJoin(GameInfoTable, eq(GameGuideTable.gameId, GameInfoTable.id))
    .where(whereClause)
  return row?.total ?? 0
}

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({
    keyword: request.nextUrl.searchParams.get('keyword') || undefined,
    page: request.nextUrl.searchParams.get('page') || undefined,
    pageSize: request.nextUrl.searchParams.get('pageSize') || undefined,
  })
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || '无效的列表参数' },
      { status: 400 },
    )
  }

  const keyword = parsed.data.keyword ?? ''
  const page = parsed.data.page
  const pageSize = parsed.data.pageSize

  try {
    const items = await readGuideRows(keyword, page, pageSize)
    if (!page || !pageSize) return NextResponse.json(items)

    const total = await countGuides(keyword)
    return NextResponse.json({
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    })
  } catch (error) {
    console.error('Fetch guide list error:', error)
    return NextResponse.json({ error: 'Failed to fetch guide list' }, { status: 500 })
  }
}
