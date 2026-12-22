'use client'

import { AnimatePresence, motion } from 'motion/react'

import { extractHeroWord } from '../../lib/visualizer-text-utils'
import { CueTimePill } from './cue-time-pill'
import { getNeighborCueText, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

const BLOCK_THEMES = [
  { block: 'bg-rose-500 text-white', tag: 'bg-amber-300 text-slate-950' },
  { block: 'bg-blue-600 text-white', tag: 'bg-emerald-300 text-slate-950' },
  { block: 'bg-amber-400 text-slate-950', tag: 'bg-rose-500 text-white' },
  { block: 'bg-emerald-500 text-slate-950', tag: 'bg-blue-600 text-white' },
] as const

export function TemperaStage({
  songId,
  cues,
  activeIndex,
  duration,
  tracks,
  onSeek,
}: VisualizerStageProps) {
  const safeIndex = activeIndex >= 0 ? activeIndex : 0
  const activeCue = cues[safeIndex]
  if (!activeCue) return null

  const nextCue = cues[safeIndex + 1]
  const palette = BLOCK_THEMES[safeIndex % BLOCK_THEMES.length]
  const heroWord = extractHeroWord(activeCue.original)
  const flipped = safeIndex % 2 === 1
  const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(activeCue, tracks)

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-6 px-4">
      <div className="relative flex min-h-56 w-full items-center justify-center sm:min-h-64">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`tempera-${songId}-${activeCue.time}-${safeIndex}`}
            initial={{ opacity: 0, x: flipped ? 26 : -26, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: flipped ? -26 : 26, scale: 1.03 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              'relative flex w-full max-w-3xl flex-col gap-3',
              flipped ? 'items-end text-right' : 'items-start text-left',
            )}
          >
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'inline-block px-2.5 py-0.5 text-xs font-bold tracking-widest uppercase tabular-nums',
                  palette.tag,
                )}
              >
                #{String(safeIndex + 1).padStart(2, '0')}
              </span>
              {heroWord ? (
                <span className="border-foreground/25 text-foreground/75 border px-2 py-0.5 text-xs font-semibold tracking-wider">
                  {heroWord}
                </span>
              ) : null}
            </div>

            {hasRomaji ? (
              <p className="text-foreground/70 text-xs font-medium tracking-wide sm:text-sm">
                {activeCue.romaji}
              </p>
            ) : null}

            {renderOriginal ? (
              <div className={cn('px-5 py-4 shadow-2xl sm:px-7 sm:py-5', palette.block)}>
                <p className="text-2xl leading-snug font-black tracking-tight text-balance sm:text-5xl">
                  {activeCue.original}
                </p>
              </div>
            ) : null}

            {hasTranslation ? (
              <div
                className={cn(
                  'bg-background/85 border px-4 py-2 backdrop-blur-md',
                  !renderOriginal && palette.block,
                )}
              >
                <p
                  className={cn(
                    'text-balance',
                    renderOriginal
                      ? 'text-foreground text-sm font-semibold sm:text-lg'
                      : 'text-2xl font-black sm:text-4xl',
                  )}
                >
                  {activeCue.translation}
                </p>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      {nextCue ? (
        <button
          type="button"
          disabled={!duration || nextCue.time > duration}
          onClick={() => onSeek(nextCue.time)}
          className="group/cue text-foreground/50 hover:text-foreground inline-flex max-w-3xl cursor-pointer items-center gap-2 text-sm font-medium transition-colors"
        >
          <span className="truncate">{getNeighborCueText(nextCue, tracks)}</span>
          {duration && nextCue.time <= duration ? <CueTimePill time={nextCue.time} /> : null}
        </button>
      ) : null}
    </div>
  )
}
