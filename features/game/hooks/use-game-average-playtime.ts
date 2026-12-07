'use client'

import { useQuery } from '@tanstack/react-query'

import { getGameAveragePlaytime } from '../game-average-playtime-api'

export function useGameAveragePlaytime(gameId: number, externalSourceIds?: string) {
  const query = useQuery({
    queryKey: ['game-average-playtime', gameId, externalSourceIds ?? ''],
    queryFn: ({ signal }) => getGameAveragePlaytime(gameId, signal),
    enabled: Boolean(gameId),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  })

  return {
    items: query.data?.items ?? [],
    isLoading: query.isLoading,
  }
}
