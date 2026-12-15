import { and, inArray, sql } from 'drizzle-orm'

import { GameIdMapTable } from '@/db/schema'

import type { DiscoverItem } from './route'
import type { db } from '@/lib/drizzle'

export async function linkDiscoverPage(
  database: typeof db,
  provider: DiscoverItem['provider'],
  items: DiscoverItem[],
) {
  if (!items.length) return []

  const providers = provider === 'bangumi' ? ['bangumi', 'bgm'] : [provider]
  const prefix = provider === 'vndb' ? 'v' : provider === 'ymgal' ? 'ga' : ''
  const normalize = (id: string) => {
    const value = id.trim().toLowerCase()
    return prefix && value.startsWith(prefix) ? value.slice(prefix.length) : value
  }
  const ids = new Set<string>()
  for (const item of items) {
    const id = normalize(item.id)
    ids.add(id)
    if (prefix) ids.add(prefix + id)
  }

  const rows = await database
    .select({ gameId: GameIdMapTable.gameId, externalId: GameIdMapTable.externalId })
    .from(GameIdMapTable)
    .where(
      and(
        inArray(GameIdMapTable.provider, providers),
        inArray(sql`lower(trim(${GameIdMapTable.externalId}))`, [...ids]),
      ),
    )
    .orderBy(GameIdMapTable.id)

  const localIds = new Map<string, number>()
  for (const row of rows) {
    const id = normalize(row.externalId)
    if (!localIds.has(id)) localIds.set(id, row.gameId)
  }
  return items.map((item) => ({ ...item, localGameId: localIds.get(normalize(item.id)) ?? null }))
}
