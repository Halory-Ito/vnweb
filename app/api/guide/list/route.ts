import { eq, count, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'

import { GameGuideTable, GuideRouteTable, GuideEndingTable, GuideStepTable } from '@/db/schema'
import { db } from '@/lib/drizzle'

export async function GET() {
  try {
    const rows = await db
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
      .leftJoin(GuideRouteTable, eq(GuideRouteTable.guideId, GameGuideTable.id))
      .leftJoin(GuideEndingTable, eq(GuideEndingTable.routeId, GuideRouteTable.id))
      .leftJoin(GuideStepTable, eq(GuideStepTable.endingId, GuideEndingTable.id))
      .groupBy(GameGuideTable.id)
      .orderBy(GameGuideTable.id)
    return NextResponse.json(
      rows.map((row) => ({
        ...row,
        percentage: row.totalSteps ? Math.round((100 * row.completedSteps) / row.totalSteps) : 0,
      })),
    )
  } catch (error) {
    console.error('Fetch guide list error:', error)
    return NextResponse.json({ error: 'Failed to fetch guide list' }, { status: 500 })
  }
}
