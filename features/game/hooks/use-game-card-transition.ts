'use client'

import { useReducedMotion } from 'motion/react'
import { useCallback, useRef } from 'react'

import {
  getActiveGameCoverTransition,
  getGameCoverLayoutId,
  markGameCoverTransition,
} from '../lib/game-cover-transition'
import { armLibraryScrollRestore } from '../lib/library-scroll-restoration'
import { useGameDetailPrefetch } from './use-game-detail-prefetch'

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
  const reduceMotion = useReducedMotion()
  const prefetchedImageRef = useRef<string | null>(null)
  const isDetailLink = gameHref.startsWith('/game/info/')
  const { prefetchData, prefetchRouteAndData, schedulePrefetch, cancelPrefetch } =
    useGameDetailPrefetch(id, gameHref, isDetailLink)
  const layoutId = isDetailLink ? getGameCoverLayoutId(id, layoutScope) : undefined
  const sharedLayoutId = reduceMotion ? undefined : layoutId
  const isReturningTransition =
    Boolean(sharedLayoutId) && getActiveGameCoverTransition(id)?.layoutId === sharedLayoutId

  function prefetchDetail() {
    if (!isDetailLink) return
    prefetchRouteAndData()

    if (cover && typeof window !== 'undefined' && prefetchedImageRef.current !== cover) {
      prefetchedImageRef.current = cover
      const img = new window.Image()
      img.src = cover
    }
  }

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
    isReturningTransition,
    isDetailLink,
    prefetchDetail,
    scheduleDetail: () => schedulePrefetch(prefetchDetail),
    cancelPrefetch,
    prefetchDetailData: prefetchData,
    activateTransition,
  }
}
