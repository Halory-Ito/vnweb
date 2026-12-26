import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'

import { getCollections } from '@/api/collection'
import { getGameCardList, getGameCardPage, getGameOptionsApi, getGameRuntimeById } from '@/api/game'
import { DEFAULT_GAME_LIBRARY_PAGE_SIZE } from '@/lib/game-library-grouping'

import type { LayoutLibraryGroup } from '@/lib/settings/layout-settings'
import type { GameLibrarySortField, GameLibrarySortOrder } from '@/types/game'

export function gameRuntimeQuery(id: number) {
  return queryOptions({
    queryKey: ['game-runtime', id],
    queryFn: () => getGameRuntimeById(id),
    gcTime: 0,
    staleTime: 0,
  })
}
export const gameOptionsQuery = queryOptions({
  queryKey: ['game-cards', 'options'],
  queryFn: ({ signal }) => getGameOptionsApi(signal),
  staleTime: 60000,
})

export function gameLibraryCardsQuery(includeNsfw: boolean) {
  return queryOptions({
    queryKey: ['game-cards', includeNsfw],
    queryFn: () => getGameCardList({ includeNsfw }),
    staleTime: Infinity,
  })
}

export type GameLibraryCardsInfiniteParams = {
  includeNsfw: boolean
  groupBy?: LayoutLibraryGroup
  folderKey?: string
  keyword?: string
  status?: string
  developer?: string
  sort?: GameLibrarySortField
  order?: GameLibrarySortOrder
  pageSize?: number
}

export function getGameLibraryCardsInfiniteKey(params: GameLibraryCardsInfiniteParams) {
  const hasFolder = params.folderKey !== undefined
  return [
    'game-cards',
    'pages',
    params.includeNsfw,
    hasFolder ? (params.groupBy ?? '') : '',
    hasFolder ? (params.folderKey ?? '') : null,
    (params.keyword ?? '').trim().toLowerCase(),
    params.status ?? '',
    params.developer ?? '',
    params.sort ?? 'last_run',
    params.order ?? 'desc',
    params.pageSize ?? DEFAULT_GAME_LIBRARY_PAGE_SIZE,
  ] as const
}

export function gameLibraryCardsInfiniteQuery(params: GameLibraryCardsInfiniteParams) {
  const pageSize = params.pageSize ?? DEFAULT_GAME_LIBRARY_PAGE_SIZE
  return infiniteQueryOptions({
    queryKey: getGameLibraryCardsInfiniteKey({ ...params, pageSize }),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getGameCardPage(
        {
          includeNsfw: params.includeNsfw,
          page: pageParam,
          pageSize,
          keyword: params.keyword,
          groupBy: params.groupBy,
          folderKey: params.folderKey,
          status: params.status,
          developer: params.developer,
          sort: params.sort ?? 'last_run',
          order: params.order ?? 'desc',
        },
        signal,
      ),
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    staleTime: Infinity,
  })
}

export const gameLibraryCollectionsQuery = queryOptions({
  queryKey: ['collections'],
  queryFn: getCollections,
  staleTime: Infinity,
})
