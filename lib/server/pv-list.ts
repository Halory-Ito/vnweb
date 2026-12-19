import { eq, sql, type SQL } from 'drizzle-orm'

import { GamePvMetadataTable as m, GamePvTable as p, PvCategoryListTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import {
  DEFAULT_PV_CATEGORIES,
  getPvCategories,
  getPvCategoryName,
  getPvFilterValue,
  getPvSource,
  LEGACY_PV_CATEGORIES,
  PV_FILTERS,
  PV_LIBRARY_FILTERS,
} from '@/lib/pv-library'

import type { PvListOptions } from '@/types/pv'

export async function ensureCategoryList() {
  await db.run(
    sql`CREATE TABLE IF NOT EXISTS pv_category_list (id integer PRIMARY KEY, names text NOT NULL)`,
  )
}

export async function getCategoryList(client: Pick<typeof db, 'select'>) {
  const [saved] = await client
    .select()
    .from(PvCategoryListTable)
    .where(eq(PvCategoryListTable.id, 1))
  const rows = await client
    .select({ url: p.url, metadata: m.metadata })
    .from(p)
    .leftJoin(m, eq(m.pvId, p.id))
  const categories = [
    ...new Set([...(saved?.names ?? DEFAULT_PV_CATEGORIES), ...getPvCategories(rows)]),
  ]
  const categoryCounts: Record<string, number> = Object.fromEntries(
    categories.map((name) => [name, 0]),
  )
  for (const row of rows) {
    const name = getPvCategoryName(row.metadata?.category)
    if (name) categoryCounts[name]++
  }
  return { rows, categories, categoryCounts }
}

export async function getPvOptions() {
  await ensureCategoryList()
  const { rows, categories, categoryCounts } = await getCategoryList(db)
  const options = Object.fromEntries(
    PV_LIBRARY_FILTERS.map(({ key }) => {
      const values = rows
        .flatMap((item) =>
          key === 'character' && item.metadata?.characters?.length
            ? item.metadata.characters.map((entry) => entry.name)
            : [getPvFilterValue(item, key)],
        )
        .filter((v): v is string => Boolean(v))
      return [
        key,
        [...new Set(values)].sort((a, b) =>
          key === 'year' ? b.localeCompare(a) : a.localeCompare(b, 'zh-CN'),
        ),
      ]
    }),
  ) as PvListOptions['options']
  return {
    options,
    categories,
    categoryCounts,
    uncategorized: rows.filter((row) => !getPvCategoryName(row.metadata?.category)).length,
  }
}

export function categoryCondition(category: string) {
  const raw = sql`coalesce(trim(json_extract(${m.metadata}, '$.category')), '')`
  const names = category
    ? [
        category,
        ...Array.from(LEGACY_PV_CATEGORIES)
          .filter(([, name]) => name === category)
          .map(([alias]) => alias),
      ]
    : ['', 'uncategorized', '未分类']
  return sql`${raw} in ${names}`
}

export async function getPvConditions(params: URLSearchParams) {
  const conditions: SQL[] = []
  const category = params.get('category')
  if (category !== null) conditions.push(categoryCondition(category))
  for (const { key } of PV_FILTERS) {
    const value = params.get(key)
    if (value && key === 'character') {
      conditions.push(
        sql`(json_extract(${m.metadata}, '$.character') = ${value} or exists (select 1 from json_each(${m.metadata}, '$.characters') as c where json_extract(c.value, '$.name') = ${value}))`,
      )
      continue
    }
    if (value) conditions.push(sql`json_extract(${m.metadata}, ${'$.' + key}) = ${value}`)
  }
  const source = params.get('source')
  if (source) {
    const rows = await db.select({ id: p.id, url: p.url }).from(p)
    const ids = rows.filter((row) => getPvSource(row.url) === source).map((row) => row.id)
    conditions.push(sql`${p.id} in (select value from json_each(${JSON.stringify(ids)}))`)
  }
  return conditions
}
