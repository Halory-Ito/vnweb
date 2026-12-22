'use client'

import { AnimatePresence, motion } from 'motion/react'

import { formatPlayerTime } from '../../lib/play-mode'
import { resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

const CAMERA_SHOTS = [
  'items-center text-center scale-100',
  'items-start text-left scale-105',
  'items-end text-right scale-95',
  'items-center text-center scale-108',
] as const

export function MetaphorStage({
  songId,
  songName,
  cues,
  activeIndex,
  tracks,
}: VisualizerStageProps) {
  const safeIndex = activeIndex >= 0 ? activeIndex : 0
  const activeCue = cues[safeIndex]
  if (!activeCue) return null

  const shotClass = CAMERA_SHOTS[safeIndex % CAMERA_SHOTS.length]
  const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(activeCue, tracks)

  return (
    <div className="text-foreground mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 sm:px-12">
      <div className="flex items-center justify-between text-xs tracking-widest uppercase tabular-nums opacity-60">
        <span className="truncate">
          FIG.{String(safeIndex + 1).padStart(2, '0')} — {songName}
        </span>
        <span>T={formatPlayerTime(activeCue.time)}</span>
      </div>

      <div className="relative flex min-h-48 w-full items-center justify-center sm:min-h-56">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`metaphor-${songId}-${activeCue.time}-${safeIndex}`}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'linear' }}
            className={cn('flex w-full flex-col gap-3', shotClass)}
          >
            {hasRomaji ? (
              <p className="text-xs font-light tracking-widest opacity-65 sm:text-sm">
                {activeCue.romaji}
              </p>
            ) : null}

            {renderOriginal ? (
              <p className="max-w-4xl text-3xl leading-tight font-light tracking-wider text-balance sm:text-6xl">
                {activeCue.original}
              </p>
            ) : null}

            {hasTranslation ? (
              <p
                className={cn(
                  'max-w-3xl leading-relaxed text-balance opacity-80',
                  renderOriginal
                    ? 'text-base font-normal sm:text-xl'
                    : 'text-3xl font-light sm:text-5xl',
                )}
              >
                {activeCue.translation}
              </p>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between text-[11px] tracking-widest uppercase tabular-nums opacity-50">
        <span>ΔE · COLLISION</span>
        <span>SHOT 0{(safeIndex % 4) + 1}</span>
      </div>
    </div>
  )
}
