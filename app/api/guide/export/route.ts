import { inArray } from 'drizzle-orm'
import { z } from 'zod'

import { GameGuideTable, GuideRouteTable } from '@/db/schema'
import { guideJsonSchema } from '@/features/guide/import-guide-schema'
import { db } from '@/lib/drizzle'
import { loadGuideEndings } from '@/lib/server/guide-details'

export async function POST(request: Request) {
  const parsed = z
    .object({ ids: z.array(z.number().int().positive()).min(1) })
    .safeParse(await request.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: '请选择攻略' }, { status: 400 })
  const ids = [...new Set(parsed.data.ids)]
  const output = new Map<number, z.infer<typeof guideJsonSchema>>()
  try {
    for (let offset = 0; offset < ids.length; offset += 400) {
      const guideIds = ids.slice(offset, offset + 400)
      const guides = await db
        .select()
        .from(GameGuideTable)
        .where(inArray(GameGuideTable.id, guideIds))
      if (guides.length !== guideIds.length)
        return Response.json({ error: '部分攻略已删除，请刷新列表' }, { status: 409 })
      const routes = await db
        .select()
        .from(GuideRouteTable)
        .where(inArray(GuideRouteTable.guideId, guideIds))
        .orderBy(GuideRouteTable.sortOrder, GuideRouteTable.id)
      const endings = await loadGuideEndings({ guideIds })
      for (const guide of guides) {
        const result = guideJsonSchema.safeParse({
          name: { 'zh-cn': guide.name },
          cover: guide.cover ?? '',
          level: guide.level ?? 0,
          tips: JSON.parse(guide.tips || '[]'),
          routes: routes
            .filter((r) => r.guideId === guide.id)
            .map((route) => ({
              name: route.name,
              endings: (endings.get(route.id) ?? []).map((e) => ({
                name: e.name,
                type: e.type ?? 'normal',
                cover: e.cover,
                requirements: e.requirements ?? undefined,
                steps: e.steps.map((step) => ({
                  type: step.type ?? 'choice',
                  content: step.content,
                  group: step.group,
                  prefix: step.prefix,
                  subfix: step.subfix,
                })),
              })),
            })),
        })
        if (!result.success)
          return Response.json(
            { error: '《' + guide.name + '》内容不符合导入格式，请检查路线、结局与步骤' },
            { status: 422 },
          )
        output.set(guide.id, result.data)
      }
    }
    const guides = ids.map((id) => output.get(id)!)
    let fileName = 'vnweb-guides.json'
    if (guides.length === 1) {
      const name = Array.from(
        guides[0].name['zh-cn'].replace(/[\\/:*?"<>|]/g, '_').replace(/\p{Cc}/gu, '_'),
      )
        .slice(0, 55)
        .join('')
      fileName = ids[0] + '-' + name + '.json'
    }
    return new Response(JSON.stringify(guides.length === 1 ? guides[0] : guides, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition':
          "attachment; filename*=UTF-8''" + encodeURIComponent(fileName).replaceAll("'", '%27'),
      },
    })
  } catch (error) {
    console.error('Export guides failed', error)
    return Response.json({ error: '导出攻略失败' }, { status: 500 })
  }
}
