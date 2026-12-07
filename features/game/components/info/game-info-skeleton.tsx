'use client'

import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'

import {
  GAME_COVER_SPRING_TRANSITION,
  getActiveGameCoverTransition,
} from '../../lib/game-cover-transition'
import { Skeleton } from '@/components/ui/skeleton'

type GameInfoSkeletonProps = {
  gameId?: string | number
}

export default function GameInfoSkeleton({ gameId }: GameInfoSkeletonProps) {
  const reduceMotion = useReducedMotion()
  const activeTransition = reduceMotion ? null : getActiveGameCoverTransition(gameId)
  const [failedCover, setFailedCover] = useState<string | null>(null)
  const showSharedCover = Boolean(activeTransition?.layoutId)
  const coverSrc = activeTransition?.cover
  const showCoverImage = Boolean(coverSrc && failedCover !== coverSrc)

  return (
    <div
      className={
        showSharedCover
          ? 'w-full space-y-6 p-4 md:p-6'
          : 'game-info-enter-skeleton w-full space-y-6 p-4 md:p-6'
      }
    >
      <div className="w-full rounded-lg">
        <div className="flex flex-col items-center justify-center gap-6 rounded-md p-4 md:flex-row md:justify-between md:gap-8">
          <div
            className={
              showSharedCover
                ? 'game-info-enter-skeleton w-full max-w-xl space-y-3'
                : 'w-full max-w-xl space-y-3'
            }
          >
            <Skeleton className="h-14 w-40 md:h-20 md:w-56" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <div className="flex gap-2">
              <Skeleton className="h-10 w-28" />
              <Skeleton className="h-10 w-24" />
            </div>
          </div>

          {showSharedCover && activeTransition ? (
            <motion.div
              data-slot="game-cover"
              layoutId={activeTransition.layoutId}
              transition={GAME_COVER_SPRING_TRANSITION}
              style={{ borderRadius: activeTransition.borderRadius }}
              className="bg-background relative my-2 aspect-3/4 w-32 shrink-0 overflow-hidden border shadow-md md:my-0 md:w-40"
            >
              {showCoverImage && coverSrc ? (
                <img
                  src={coverSrc}
                  alt={activeTransition.title ? `${activeTransition.title}封面` : '游戏封面'}
                  onError={() => setFailedCover(coverSrc)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Skeleton className="h-full w-full rounded-none" />
              )}
            </motion.div>
          ) : (
            <Skeleton className="my-2 h-44 w-32 shrink-0 rounded-md border md:my-0 md:h-56 md:w-40" />
          )}
        </div>
      </div>

      <div
        className={
          showSharedCover
            ? 'game-info-enter-skeleton grid gap-4 md:grid-cols-2 xl:grid-cols-4'
            : 'grid gap-4 md:grid-cols-2 xl:grid-cols-4'
        }
      >
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>

      <div className={showSharedCover ? 'game-info-enter-skeleton space-y-4' : 'space-y-4'}>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-10 w-20" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-16" />
          <Skeleton className="h-10 w-16" />
          <Skeleton className="h-10 w-20" />
          <Skeleton className="h-10 w-16" />
        </div>
        <div className="rounded-md border p-4">
          <div className="space-y-3">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-28 w-full" />
          </div>
        </div>
      </div>
    </div>
  )
}
