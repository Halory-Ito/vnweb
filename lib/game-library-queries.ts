import { queryOptions } from '@tanstack/react-query'

import { getCollections } from '@/api/collection'
import { getGameCardList, getGameOptionsApi, getGameRuntimeById } from '@/api/game'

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

export const gameLibraryCollectionsQuery = queryOptions({
  queryKey: ['collections'],
  queryFn: getCollections,
  staleTime: Infinity,
})
