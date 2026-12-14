'use client'

import 'atropos/css'
import Atropos from 'atropos/react'
import { motion, useReducedMotion } from 'motion/react'
import { useState, type KeyboardEvent } from 'react'

import { useGameCoverArtwork } from '../../hooks/use-game-cover-artwork'
import { useGameCoverHover } from '../../hooks/use-game-cover-hover'
import {
  GAME_COVER_SPRING_TRANSITION,
  getActiveGameCoverTransition,
} from '../../lib/game-cover-transition'
import { GameCoverPreviewDialog } from './game-cover-preview-dialog'
import { cn } from '@/lib/utils'

const BOX_SIZE_CLASS = 'w-32 md:w-40'
const BOX_FACES = [
  'inset-y-0 right-full w-3 origin-right -rotate-y-90 bg-muted-foreground',
  'inset-y-0 left-full w-3 origin-left rotate-y-90 bg-foreground/60',
  'inset-x-0 bottom-full h-3 origin-bottom rotate-x-90 bg-muted-foreground',
  'inset-x-0 top-full h-3 origin-top -rotate-x-90 bg-foreground/70',
]

type GameCoverProps = {
  gameId?: number | string
  cover: string
  background: string
  logo: string
  title: string
  className?: string
}

export default function GameCover({
  gameId,
  cover,
  background,
  logo,
  title,
  className,
}: GameCoverProps) {
  const hasHoverEffect = useGameCoverHover()
  const reduceMotion = useReducedMotion()
  const [previewOpen, setPreviewOpen] = useState(false)
  const activeTransition = reduceMotion ? null : getActiveGameCoverTransition(gameId)
  const sharedLayoutId = activeTransition?.layoutId
  const {
    artwork,
    isParallax,
    isLandscape,
    naturalSize,
    foreground,
    measureArtwork,
    onArtworkLoad,
    markFailed,
  } = useGameCoverArtwork(cover, background, logo)

  if (!artwork) {
    return (
      <motion.div
        data-slot="game-cover"
        layoutId={sharedLayoutId}
        transition={GAME_COVER_SPRING_TRANSITION}
        className={cn(
          'flex h-44 shrink-0 items-center justify-center rounded-md border text-sm md:h-56',
          BOX_SIZE_CLASS,
          !sharedLayoutId && className,
        )}
      >
        游戏封面
      </motion.div>
    )
  }

  const surface = cn(
    'bg-background relative block overflow-hidden border',
    isParallax ? (isLandscape ? 'rounded-xl' : 'rounded-lg') : 'rounded-xs',
  )
  const artworkLayers = (
    <>
      <img
        key={artwork}
        ref={measureArtwork}
        src={artwork}
        alt={title ? `${title}封面` : '游戏封面'}
        draggable={false}
        onLoad={onArtworkLoad}
        onError={() => markFailed(artwork)}
        data-atropos-offset={isParallax ? -5 : undefined}
        className={cn(
          'pointer-events-none block h-auto w-full object-cover',
          isParallax && hasHoverEffect && 'scale-112',
        )}
      />
      {foreground && (
        <img
          src={foreground}
          alt=""
          draggable={false}
          onError={() => markFailed(foreground)}
          data-atropos-offset={2.5}
          data-game-cover-logo=""
          className={cn(
            'pointer-events-none absolute object-contain drop-shadow-md',
            isLandscape
              ? 'inset-y-0 left-[9%] my-auto h-[48%] w-[42%] object-left'
              : 'inset-x-0 bottom-[9%] mx-auto h-[24%] w-[80%] object-bottom',
          )}
        />
      )}
    </>
  )
  const size = isLandscape ? 'w-full max-w-88 md:w-[42%]' : BOX_SIZE_CLASS
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setPreviewOpen(true)
    }
  }

  return (
    <>
      <motion.div
        data-slot="game-cover"
        layoutId={sharedLayoutId}
        transition={GAME_COVER_SPRING_TRANSITION}
        role="button"
        tabIndex={0}
        aria-label={title ? `查看${title}封面大图` : '查看游戏封面大图'}
        onClick={() => setPreviewOpen(true)}
        onKeyDown={handleKeyDown}
        className={cn(
          'focus-visible:ring-ring my-2 shrink-0 cursor-zoom-in rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-offset-2 md:my-0',
          size,
          !sharedLayoutId && className,
        )}
      >
        {hasHoverEffect ? (
          <Atropos
            key={isParallax ? 'parallax' : 'box'}
            activeOffset={isParallax ? 18 : 24}
            rotateXMax={isParallax ? 10 : 16}
            rotateYMax={isParallax ? 12 : 20}
            rotateTouch={false}
            shadowOffset={28}
            innerClassName={surface}
            rotateChildren={
              !isParallax &&
              BOX_FACES.map((face) => (
                <span
                  key={face}
                  aria-hidden="true"
                  className={cn('pointer-events-none absolute backface-hidden', face)}
                />
              ))
            }
          >
            {artworkLayers}
          </Atropos>
        ) : (
          <div className={surface}>{artworkLayers}</div>
        )}
      </motion.div>

      <GameCoverPreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        artwork={artwork}
        foreground={foreground}
        title={title}
        isParallax={isParallax}
        isLandscape={isLandscape}
        hasHoverEffect={hasHoverEffect}
        naturalSize={naturalSize}
        onImageError={markFailed}
      />
    </>
  )
}
