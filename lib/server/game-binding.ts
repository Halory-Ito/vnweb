import { and, inArray, sql } from 'drizzle-orm'

import { GameIdMapTable } from '@/db/schema'

import type { db } from '@/lib/drizzle'

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

export class GameBindingConflict extends Error {
  constructor() {
    super('该平台条目已绑定到其他本地游戏，请刷新后查看')
  }
}

export async function checkGameBinding(
  tx: Transaction,
  source: { provider: string; externalId: string },
  gameId?: number,
) {
  const provider = source.provider.trim().toLowerCase()
  const providers = ['bgm', 'bangumi'].includes(provider) ? ['bgm', 'bangumi'] : [provider]
  const prefix = provider === 'vndb' ? 'v' : provider === 'ymgal' ? 'ga' : ''
  const id = source.externalId.trim()
  const numeric = prefix ? id.toLowerCase().replace(new RegExp('^' + prefix), '') : id
  const condition =
    prefix && /^\d+$/.test(numeric)
      ? inArray(sql`lower(trim(${GameIdMapTable.externalId}))`, [numeric, prefix + numeric])
      : sql`trim(${GameIdMapTable.externalId}) = ${id}`
  const rows = await tx
    .select({ gameId: GameIdMapTable.gameId })
    .from(GameIdMapTable)
    .where(and(inArray(sql`lower(trim(${GameIdMapTable.provider}))`, providers), condition))
  if (rows.some((row) => row.gameId !== gameId)) throw new GameBindingConflict()
  return rows.length > 0
}
