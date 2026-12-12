import { eq, inArray } from 'drizzle-orm'

import { CollectionTable, CollectionGameTable, GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'

export async function addCollectionGames(collectionId: number, ids: number[]) {
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({ id: CollectionTable.id })
      .from(CollectionTable)
      .where(eq(CollectionTable.id, collectionId))
    if (!target) return null
    const links = await tx
      .select({ id: CollectionGameTable.gameId })
      .from(CollectionGameTable)
      .where(eq(CollectionGameTable.collectionId, collectionId))
    const existing = new Set(links.map((row) => row.id))
    let successCount = 0
    // 为 SQLite 的绑定变量数量留出余量。
    for (let i = 0; i < ids.length; i += 400) {
      const chunk = ids.slice(i, i + 400)
      const games = await tx
        .select({ id: GameInfoTable.id })
        .from(GameInfoTable)
        .where(inArray(GameInfoTable.id, chunk))
      successCount += games.length
      const valid = new Set(games.map((row) => row.id))
      const fresh = chunk.filter((id) => valid.has(id) && !existing.has(id))
      if (fresh.length)
        await tx
          .insert(CollectionGameTable)
          .values(fresh.map((gameId) => ({ collectionId, gameId })))
    }
    if (successCount)
      await tx
        .update(CollectionTable)
        .set({ updatedAt: new Date().toISOString() })
        .where(eq(CollectionTable.id, collectionId))
    return { successCount }
  })
}
