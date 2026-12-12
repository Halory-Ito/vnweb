'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useRef, useEffect } from 'react'

import { getGameById } from '@/api/game'

export function useGameDetailPrefetch(gameId: string, href: string, enabled = true) {
  const queryClient = useQueryClient()
  const router = useRouter()

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  function cancelPrefetch() {
    clearTimeout(timer.current)
  }
  useEffect(() => cancelPrefetch, [href, enabled])
  function schedulePrefetch(callback: () => void) {
    cancelPrefetch()
    timer.current = setTimeout(callback, 180)
  }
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

  return { prefetchData, prefetchRouteAndData, schedulePrefetch, cancelPrefetch }
}
