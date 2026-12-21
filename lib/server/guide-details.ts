import { eq, inArray } from 'drizzle-orm'

import { GuideRouteTable, GuideEndingTable, GuideStepTable } from '@/db/schema'
import { db } from '@/lib/drizzle'

export async function loadGuideEndings(
  scope: { guideIds: number[] } | { guideId: number } | { routeId: number },
) {
  const filter =
    'guideIds' in scope
      ? inArray(GuideRouteTable.guideId, scope.guideIds)
      : 'guideId' in scope
        ? eq(GuideRouteTable.guideId, scope.guideId)
        : eq(GuideRouteTable.id, scope.routeId)
  const rows = await db
    .select({ ending: GuideEndingTable, step: GuideStepTable })
    .from(GuideRouteTable)
    .innerJoin(GuideEndingTable, eq(GuideEndingTable.routeId, GuideRouteTable.id))
    .leftJoin(GuideStepTable, eq(GuideStepTable.endingId, GuideEndingTable.id))
    .where(filter)
    .orderBy(GuideEndingTable.id, GuideStepTable.id)
  const groups = new Map<number, ReturnType<typeof createEnding>[]>()
  let current: ReturnType<typeof createEnding> | undefined
  for (const { ending, step } of rows) {
    if (current?.id !== ending.id) {
      current = createEnding(ending)
      const group = groups.get(ending.routeId) ?? []
      group.push(current)
      groups.set(ending.routeId, group)
    }
    if (step) current.steps.push(formatStep(step))
  }
  return groups
}

function createEnding(ending: typeof GuideEndingTable.$inferSelect) {
  return {
    ...ending,
    finished: Boolean(ending.finished),
    cover: ending.cover || undefined,
    steps: [] as ReturnType<typeof formatStep>[],
  }
}
function formatStep(step: typeof GuideStepTable.$inferSelect) {
  return {
    id: String(step.id),
    type: step.type,
    content: step.content,
    group: step.group || undefined,
    prefix: step.prefix || undefined,
    subfix: step.subfix || undefined,
    finished: Boolean(step.finished),
  }
}
