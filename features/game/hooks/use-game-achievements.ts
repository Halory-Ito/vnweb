import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { getGameSteamAchievements } from '../game-achievements-api'

const PAGE_SIZE = 40

export function useGameAchievements(gameId: number) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const query = useQuery({
    queryKey: ['game-steam-achievements', gameId],
    queryFn: ({ signal }) => getGameSteamAchievements(gameId, signal),
    staleTime: 60_000,
    retry: false,
  })
  const items = query.data?.items ?? []

  return {
    data: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    isFetching: query.isFetching,
    refresh: query.refetch,
    visibleItems: items.slice(0, visibleCount),
    hasMore: visibleCount < items.length,
    loadMore: () => setVisibleCount((count) => count + PAGE_SIZE),
  }
}
