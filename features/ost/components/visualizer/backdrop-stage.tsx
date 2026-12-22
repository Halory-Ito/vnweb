'use client'

import { AnimatePresence, motion } from 'motion/react'

import { CueTimePill } from './cue-time-pill'
import { getNeighborCueText, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

export function BackdropStage({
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

  const prevCue = safeIndex > 0 ? cues[safeIndex - 1] : undefined
  const nextCue = cues[safeIndex + 1]
  const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(activeCue, tracks)

  return (
    <div className="flex w-full max-w-4xl flex-col items-center gap-6 px-4 text-center">
      {prevCue ? (
        <button
          type="button"
          disabled={!duration || prevCue.time > duration}
          onClick={() => onSeek(prevCue.time)}
          className="group/cue text-foreground/32 hover:text-foreground/80 inline-flex max-w-3xl cursor-pointer items-center gap-2 text-sm font-medium transition-opacity sm:text-base"
        >
          <span className="truncate">{getNeighborCueText(prevCue, tracks)}</span>
          {duration && prevCue.time <= duration ? <CueTimePill time={prevCue.time} /> : null}
        </button>
      ) : (
        <div className="h-7" aria-hidden="true" />
      )}

      <div className="relative flex min-h-36 w-full items-center justify-center sm:min-h-48">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`backdrop-${songId}-${activeCue.time}-${safeIndex}`}
            initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -16, filter: 'blur(6px)' }}
            transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
            className="w-full space-y-3 px-2"
          >
            {hasRomaji ? (
              <p className="text-foreground/85 text-sm font-medium tracking-wide drop-shadow-[0_1px_10px_rgba(0,0,0,0.45)] sm:text-lg">
                {activeCue.romaji}
              </p>
            ) : null}

            {renderOriginal ? (
              <p className="text-foreground text-3xl leading-snug font-bold tracking-tight text-balance drop-shadow-[0_2px_18px_rgba(0,0,0,0.45)] sm:text-5xl">
                {activeCue.original}
              </p>
            ) : null}

            {hasTranslation ? (
              <p
                className={cn(
                  'leading-relaxed text-balance drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)]',
                  renderOriginal
                    ? 'text-foreground/85 text-base font-medium sm:text-2xl'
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
        <button
          type="button"
          disabled={!duration || nextCue.time > duration}
          onClick={() => onSeek(nextCue.time)}
          className="group/cue text-foreground/48 hover:text-foreground/85 inline-flex max-w-3xl cursor-pointer items-center gap-2 text-sm font-medium transition-opacity sm:text-base"
        >
          <span className="truncate">{getNeighborCueText(nextCue, tracks)}</span>
          {duration && nextCue.time <= duration ? <CueTimePill time={nextCue.time} /> : null}
        </button>
      ) : (
        <div className="h-7" aria-hidden="true" />
      )}
    </div>
  )
}
