'use client'

import { AnimatePresence, motion } from 'motion/react'

import { extractHeroWord } from '../../lib/visualizer-text-utils'
import { CueTimePill } from './cue-time-pill'
import { getNeighborCueText, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

const LAYOUT_ALIGN = [
  'items-start text-left',
  'items-center text-center',
  'items-end text-right',
] as const

export function SonnetStage({
  songId,
  songName,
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
  const heroWord = extractHeroWord(activeCue.original)
  const alignClass = LAYOUT_ALIGN[safeIndex % LAYOUT_ALIGN.length]
  const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(activeCue, tracks)

  return (
    <div className="relative mx-auto flex w-full max-w-5xl flex-col justify-center px-6 py-8 sm:px-12">
      {/* 镂空背景巨字 */}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={`sonnet-hero-${safeIndex}-${heroWord}`}
          aria-hidden="true"
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          style={{
            WebkitTextStroke: '1.5px color-mix(in oklch, var(--foreground) 16%, transparent)',
            color: 'transparent',
          }}
          className="pointer-events-none absolute inset-x-4 top-1/2 -z-10 -translate-y-1/2 truncate text-center text-7xl font-black tracking-widest uppercase select-none sm:text-9xl"
        >
          {heroWord}
        </motion.div>
      </AnimatePresence>

      {/* 四角取景框 */}
      <div className="border-foreground/15 relative rounded-xl border px-6 py-8 sm:px-10 sm:py-12">
        <div className="text-muted-foreground mb-5 flex items-center justify-between text-xs tracking-widest uppercase tabular-nums">
          <span className="truncate">{songName}</span>
          <span>
            {String(safeIndex + 1).padStart(2, '0')} / {String(cues.length).padStart(2, '0')}
          </span>
        </div>

        <div className="relative min-h-36 sm:min-h-44">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={`sonnet-${songId}-${activeCue.time}-${safeIndex}`}
              initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -14, filter: 'blur(8px)' }}
              transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
              className={cn('flex flex-col gap-3', alignClass)}
            >
              <span className="h-0.5 w-12 bg-amber-400/75" aria-hidden="true" />

              {hasRomaji ? (
                <p className="text-foreground/60 text-xs font-medium tracking-wider sm:text-sm">
                  {activeCue.romaji}
                </p>
              ) : null}

              {renderOriginal ? (
                <p className="text-foreground max-w-3xl text-3xl leading-snug font-bold tracking-tight text-balance sm:text-5xl">
                  {activeCue.original}
                </p>
              ) : null}

              {hasTranslation ? (
                <p
                  className={cn(
                    'max-w-2xl leading-relaxed text-balance',
                    renderOriginal
                      ? 'text-foreground/75 text-base font-medium sm:text-xl'
                      : 'text-foreground text-3xl font-bold sm:text-5xl',
                  )}
                >
                  {activeCue.translation}
                </p>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>

        {nextCue ? (
          <div className="border-foreground/10 mt-6 flex justify-end border-t pt-3">
            <button
              type="button"
              disabled={!duration || nextCue.time > duration}
              onClick={() => onSeek(nextCue.time)}
              className="group/cue text-foreground/45 hover:text-foreground/85 inline-flex max-w-full cursor-pointer items-center gap-2 text-xs font-medium transition-colors sm:text-sm"
            >
              <span className="truncate">{getNeighborCueText(nextCue, tracks)}</span>
              {duration && nextCue.time <= duration ? <CueTimePill time={nextCue.time} /> : null}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
