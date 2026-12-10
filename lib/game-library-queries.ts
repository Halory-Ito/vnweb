import { queryOptions } from '@tanstack/react-query'

import { getCollections } from '@/api/collection'
import { getGameCardList } from '@/api/game'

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
