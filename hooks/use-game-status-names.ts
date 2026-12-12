'use client'

import { queryOptions, useQuery } from '@tanstack/react-query'

import { getGameStatusSnapshot } from '@/api/status-settings'
import { primeStatusColors } from '@/lib/settings/status-settings'

export const gameStatusNamesQuery = queryOptions({
  queryKey: ['game-status-names'],
  queryFn: async () => {
    const { names, data } = await getGameStatusSnapshot()
    primeStatusColors(data)
    return names
  },
  staleTime: Infinity,
})

export function useGameStatusNames() {
  return useQuery(gameStatusNamesQuery)
}
