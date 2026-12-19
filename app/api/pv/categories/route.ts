import { sql } from 'drizzle-orm'

import { GamePvMetadataTable, PvCategoryListTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getPvCategoryName } from '@/lib/pv-library'
import { categoryCondition, ensureCategoryList, getCategoryList } from '@/lib/server/pv-list'
import { ensurePvMetadataSchema } from '@/lib/server/pv-metadata'

function error(message: string, status = 400) {
  return Response.json({ error: message }, { status })
}

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return error('请求格式错误')
  const body = await request.json().catch(() => null)
  const action = body?.action
  if (!['create', 'rename', 'delete'].includes(action)) return error('无效操作')
  const previous = typeof body.previous === 'string' ? body.previous : ''
  const name = action !== 'delete' && typeof body.name === 'string' ? body.name.trim() : ''
  if (action !== 'create' && !previous) return error('请选择分类')
  if (
    action !== 'delete' &&
    (!name ||
      name.length > 100 ||
      /\p{Cc}/u.test(name) ||
      getPvCategoryName(name) !== name ||
      name === '全部分类')
  )
    return error('请输入有效的分类名称，不能使用保留名称')
  try {
    await ensurePvMetadataSchema()
    await ensureCategoryList()
    return await db.transaction(async (tx) => {
      const { categories, categoryCounts } = await getCategoryList(tx)
      if (action !== 'create' && !categories.includes(previous))
        return error('分类已变更，请重新选择', 409)
      if (action === 'delete' && body.count !== categoryCounts[previous])
        return error('关联 PV 数量已变更，请重新确认', 409)
      if (
        name &&
        categories.some(
          (item) =>
            (action === 'create' || item !== previous) && item.toLowerCase() === name.toLowerCase(),
        )
      )
        return error('分类名称已存在', 409)
      const names =
        action === 'create'
          ? [...categories, name]
          : categories.map((item) => (item === previous ? name : item)).filter(Boolean)
      await tx
        .insert(PvCategoryListTable)
        .values({ id: 1, names })
        .onConflictDoUpdate({ target: PvCategoryListTable.id, set: { names } })
      if (action !== 'create') {
        await tx
          .update(GamePvMetadataTable)
          .set({ metadata: sql`json_set(${GamePvMetadataTable.metadata}, '$.category', ${name})` })
          .where(categoryCondition(previous))
      }
      return Response.json({ ok: true })
    })
  } catch {
    return error('分类保存失败，请重试', 500)
  }
}
