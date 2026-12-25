import { desc, eq } from 'drizzle-orm'

import { GameInfoTable, GamePlayTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { gameMetadataSearchColumns, getGameSearchMetadata } from '@/lib/server/game-metadata-search'
import { latestGameRuns } from '@/lib/server/latest-game-runs'

import type { GameCardListItem } from '@/types/game'

export async function getServerGameCardList(includeNsfw = true): Promise<GameCardListItem[]> {
  const gameListQuery = db
    .select({
      id: GameInfoTable.id,
      name: GameInfoTable.name,
      nameCn: GameInfoTable.nameCn,
      cover: GameInfoTable.cover,
      ...gameMetadataSearchColumns,
      tags: GameInfoTable.tags,
      createdAt: GameInfoTable.createdAt,
    })
    .from(GameInfoTable)
    .orderBy(desc(GameInfoTable.id))

  const [games, plays, latestTimerEndAtMap] = await Promise.all([
    includeNsfw ? gameListQuery : gameListQuery.where(eq(GameInfoTable.nsfw, 0)),
    db
      .select({
        gameId: GamePlayTable.gameId,
        totalPlayTime: GamePlayTable.totalPlayTime,
        rating: GamePlayTable.rating,
        status: GamePlayTable.status,
      })
      .from(GamePlayTable),
    latestGameRuns(),
  ])

  const playMap = new Map(
    plays.map((play) => [
      play.gameId,
      {
        totalPlayTime: play.totalPlayTime ?? 0,
        rating: play.rating ?? 0,
        status: play.status ?? 0,
      },
    ]),
  )

  return games.map((game) => {
    const play = playMap.get(game.id)
    return {
      id: String(game.id),
      title: game.nameCn || game.name,
      originalTitle: game.name,
      searchMetadata: getGameSearchMetadata(game),
      tags: game.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
      cover: game.cover?.trim() || '',
      developer: game.developer,
      publisher: game.publisher,
      publishAt: game.date || '',
      lastRunAt: latestTimerEndAtMap.get(game.id) || '',
      addedAt: game.createdAt || '',
      playTime: play?.totalPlayTime || 0,
      rating: play?.rating || 0,
      status: play?.status ?? 0,
    }
  })
}
