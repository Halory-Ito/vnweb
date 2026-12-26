import { desc, eq } from 'drizzle-orm'

import { GameInfoTable, GamePlayTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import {
  DEFAULT_GAME_LIBRARY_PAGE_SIZE,
  buildLibraryFilterOptions,
  getLibraryFolderKeys,
  matchesLibraryGameSearch,
  normalizeGameLibrarySortField,
  normalizeGameLibrarySortOrder,
  sortLibraryGames,
} from '@/lib/game-library-grouping'
import { gameMetadataSearchColumns, getGameSearchMetadata } from '@/lib/server/game-metadata-search'
import { readGameStatusSettings } from '@/lib/server/game-status-settings'
import { latestGameRuns } from '@/lib/server/latest-game-runs'

import type { LibraryGroup } from '@/lib/game-library-grouping'
import type { GameStatusNames } from '@/lib/game-status'
import type {
  GameCardListItem,
  GameCardListPage,
  GameLibrarySortField,
  GameLibrarySortOrder,
} from '@/types/game'

export type GameCardPageParams = {
  includeNsfw?: boolean
  page?: number
  pageSize?: number
  keyword?: string
  groupBy?: LibraryGroup
  folderKey?: string
  status?: string
  developer?: string
  sort?: GameLibrarySortField
  order?: GameLibrarySortOrder
}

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

export function paginateGameCardList(
  allGames: readonly GameCardListItem[],
  params: Omit<GameCardPageParams, 'includeNsfw'>,
  statusNames?: GameStatusNames,
): GameCardListPage {
  const page = Math.max(1, Math.trunc(params.page ?? 1))
  const pageSize = Math.min(
    120,
    Math.max(1, Math.trunc(params.pageSize ?? DEFAULT_GAME_LIBRARY_PAGE_SIZE)),
  )
  const keyword = (params.keyword ?? '').trim().toLowerCase()
  const status = (params.status ?? '').trim()
  const developer = (params.developer ?? '').trim()
  const sort = normalizeGameLibrarySortField(params.sort)
  const order = normalizeGameLibrarySortOrder(params.order)
  const groupBy = params.groupBy
  const folderKey = params.folderKey

  const scopedGames =
    folderKey === undefined || !groupBy
      ? allGames
      : allGames.filter((game) =>
          getLibraryFolderKeys(game, groupBy, statusNames).includes(folderKey),
        )

  const filterOptions = page === 1 ? buildLibraryFilterOptions(scopedGames, statusNames) : undefined

  const developerKey = developer.startsWith('developer:')
    ? developer.slice('developer:'.length)
    : developer

  const filteredGames =
    !keyword && !status && !developer
      ? scopedGames
      : scopedGames.filter(
          (game) =>
            (!keyword || matchesLibraryGameSearch(game, keyword)) &&
            (!status || getLibraryFolderKeys(game, 'status', statusNames).includes(status)) &&
            (!developer || getLibraryFolderKeys(game, 'developer').includes(developerKey)),
        )

  const sorted = sortLibraryGames(filteredGames, sort, order)
  const start = (page - 1) * pageSize
  const items = sorted.slice(start, start + pageSize)

  return {
    items,
    total: sorted.length,
    page,
    pageSize,
    hasMore: start + items.length < sorted.length,
    ...(filterOptions ? { filterOptions } : {}),
  }
}

export async function getServerGameCardPage(
  params: GameCardPageParams = {},
): Promise<GameCardListPage> {
  const includeNsfw = params.includeNsfw ?? true
  const page = Math.max(1, Math.trunc(params.page ?? 1))
  const needsStatusNames =
    page === 1 ||
    Boolean(params.status) ||
    (params.groupBy === 'status' && params.folderKey !== undefined)

  const [allGames, statusSettings] = await Promise.all([
    getServerGameCardList(includeNsfw),
    needsStatusNames ? readGameStatusSettings() : Promise.resolve(undefined),
  ])

  return paginateGameCardList(allGames, params, statusSettings?.names)
}
