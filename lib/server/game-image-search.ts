import { createHash } from 'node:crypto'

import {
  searchDanbooruImages,
  searchGelbooruImages,
  searchMoebooruImages,
  searchSafebooruImages,
  searchWallhavenImages,
} from './game-image-search/booru-sources'
import {
  searchGiantBombImages,
  searchIgdbImages,
  searchRawgImages,
  searchTheGamesDbImages,
} from './game-image-search/game-db-sources'
import { filterLocalImages } from './game-image-search/local-filters'
import {
  searchBangumiImages,
  searchSteamGridDBImages,
  searchSteamImages,
  searchVndbImages,
} from './game-image-search/public-sources'
import { MAX_RESULT_ITEMS, type ImageSearchResult } from './game-image-search/shared'
import {
  DEFAULT_GAME_IMAGE_SOURCE,
  type GameImageSource,
  type GameImageType,
} from '@/lib/game-image-sources'
import { readPlatformSettings } from '@/lib/server/platform-settings'

import type { GameImageFilters, GameImageSearchPage, GameImageSearchResult } from '@/types/game'

export type { ImageSearchResult }

type GameImageSearchQuery = {
  source?: GameImageSource
  keyword: string
  imageType: GameImageType
  includeNsfw?: boolean
  pagination?: GameImageSearchPage
  filters?: GameImageFilters
}

const completeListSources = new Set<GameImageSource>([
  'vndb',
  'steam',
  'bangumi',
  'steamgriddb',
  'igdb',
  'rawg',
  'thegamesdb',
  'giantbomb',
])
const completeLists = new Map<string, { result: Promise<ImageSearchResult>; expiresAt: number }>()
const COMPLETE_LIST_TTL_MS = 60_000
const MAX_CACHED_LISTS = 16

async function loadCompleteList(query: GameImageSearchQuery, source: GameImageSource) {
  const { keyword, imageType, includeNsfw } = query
  const settings = await readPlatformSettings()
  const key = createHash('sha256')
    .update(
      JSON.stringify([source, keyword, imageType, includeNsfw, query.filters, settings[source]]),
    )
    .digest('hex')
  const cached = completeLists.get(key)
  if (cached && Date.now() < cached.expiresAt) return cached.result

  const result = loadGameImages(query).then(async (result) =>
    query.filters
      ? { ...result, items: await filterLocalImages(result.items, query.filters) }
      : result,
  )
  const entry = { result, expiresAt: Date.now() + COMPLETE_LIST_TTL_MS }
  completeLists.delete(key)
  completeLists.set(key, entry)
  if (completeLists.size > MAX_CACHED_LISTS) {
    const oldest = completeLists.keys().next()
    if (!oldest.done) completeLists.delete(oldest.value)
  }

  try {
    const loaded = await result
    entry.expiresAt = Date.now() + COMPLETE_LIST_TTL_MS
    return loaded
  } catch (error) {
    if (completeLists.get(key) === entry) completeLists.delete(key)
    throw error
  }
}

/** 按指定图源搜索游戏封面、背景、图标或徽标资源。 */
export async function searchGameImagesFromSource(
  query: GameImageSearchQuery,
): Promise<GameImageSearchResult> {
  const { pagination } = query
  const source = query.source ?? DEFAULT_GAME_IMAGE_SOURCE
  let result =
    pagination && completeListSources.has(source)
      ? await loadCompleteList(query, source)
      : await loadGameImages(query)
  if (!pagination && completeListSources.has(source) && query.filters)
    result = { ...result, items: await filterLocalImages(result.items, query.filters) }
  if (!pagination) {
    const unbounded = source === 'vndb' && query.imageType === 'cover'
    const items = unbounded ? result.items : result.items.slice(0, MAX_RESULT_ITEMS)
    return { ...result, items, total: items.length }
  }

  if (result.total !== undefined) return { ...result, total: result.total }

  const start = (pagination.page - 1) * pagination.pageSize
  return {
    ...result,
    items: result.items.slice(start, start + pagination.pageSize),
    total: result.items.length,
  }
}

async function loadGameImages({
  source = DEFAULT_GAME_IMAGE_SOURCE,
  keyword,
  imageType,
  includeNsfw,
  pagination,
  filters,
}: GameImageSearchQuery): Promise<ImageSearchResult> {
  switch (source) {
    case 'vndb':
      return searchVndbImages(keyword, imageType, includeNsfw ?? false)
    case 'steam':
      return searchSteamImages(keyword, imageType)
    case 'bangumi':
      return searchBangumiImages(keyword)
    case 'yandere':
      return searchMoebooruImages('yandere', keyword, imageType, includeNsfw, pagination, filters)
    case 'konachan':
      return searchMoebooruImages('konachan', keyword, imageType, includeNsfw, pagination, filters)
    case 'safebooru':
      return searchSafebooruImages(keyword, imageType, pagination, filters)
    case 'steamgriddb':
      return searchSteamGridDBImages(keyword, imageType, Boolean(pagination), filters)
    case 'igdb':
      return searchIgdbImages(keyword, imageType)
    case 'rawg':
      return searchRawgImages(keyword, Boolean(pagination))
    case 'thegamesdb':
      return searchTheGamesDbImages(keyword, imageType)
    case 'giantbomb':
      return searchGiantBombImages(keyword, imageType)
    case 'danbooru':
      return searchDanbooruImages(keyword, imageType, includeNsfw, pagination, filters)
    case 'gelbooru':
      return searchGelbooruImages(keyword, imageType, includeNsfw, pagination, filters)
    case 'wallhaven':
      return searchWallhavenImages(keyword, imageType, includeNsfw, pagination, filters)
  }
}
