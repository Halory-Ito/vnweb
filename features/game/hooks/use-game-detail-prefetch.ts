'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'

import { getGameById } from '@/api/game'

export function useGameDetailPrefetch(gameId: string, href: string, enabled = true) {
  const queryClient = useQueryClient()
  const router = useRouter()

  function prefetchData() {
    if (!enabled) return
    void queryClient.prefetchQuery({
      queryKey: ['game', gameId],
      queryFn: () => getGameById(gameId),
    })
  }

  function prefetchRouteAndData() {
    if (!enabled) return
    router.prefetch(href)
    prefetchData()
  }

  return { prefetchData, prefetchRouteAndData }
}
