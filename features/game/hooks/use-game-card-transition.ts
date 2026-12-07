'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useReducedMotion } from 'motion/react'
import { useRouter } from 'next/navigation'
import { useCallback, useRef } from 'react'

import { getGameCoverLayoutId, markGameCoverTransition } from '../lib/game-cover-transition'
import { armLibraryScrollRestore } from '../lib/library-scroll-restoration'
import { getGameById } from '@/api'

type UseGameCardTransitionParams = {
  id: string
  gameHref: string
  cover: string
  title: string
  borderRadius: number
  layoutScope?: string
}

export function useGameCardTransition({
  id,
  gameHref,
  cover,
  title,
  borderRadius,
  layoutScope,
}: UseGameCardTransitionParams) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const reduceMotion = useReducedMotion()
  const prefetchedImageRef = useRef<string | null>(null)
  const isDetailLink = gameHref.startsWith('/game/info/')
  const layoutId = isDetailLink ? getGameCoverLayoutId(id, layoutScope) : undefined
  const sharedLayoutId = reduceMotion ? undefined : layoutId

  const prefetchDetail = useCallback(() => {
    if (!isDetailLink) return
    const gameId = String(id)
    router.prefetch(gameHref)
    void queryClient.prefetchQuery({
      queryKey: ['game', gameId],
      queryFn: () => getGameById(gameId),
      staleTime: 30_000,
    })

    if (cover && typeof window !== 'undefined' && prefetchedImageRef.current !== cover) {
      prefetchedImageRef.current = cover
      const img = new window.Image()
      img.src = cover
    }
  }, [cover, gameHref, id, isDetailLink, queryClient, router])

  const activateTransition = useCallback(() => {
    if (isDetailLink) {
      armLibraryScrollRestore()
    }
    if (!sharedLayoutId) return
    markGameCoverTransition({
      gameId: String(id),
      layoutId: sharedLayoutId,
      cover,
      title,
      borderRadius,
    })
  }, [borderRadius, cover, id, isDetailLink, sharedLayoutId, title])

  return {
    sharedLayoutId,
    isDetailLink,
    prefetchDetail,
    activateTransition,
  }
}
