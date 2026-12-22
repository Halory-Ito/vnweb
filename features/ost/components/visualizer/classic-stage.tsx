'use client'

import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useRef } from 'react'

import { useSmoothLineProgress } from '../../hooks/use-smooth-line-progress'
import { seededUnit, splitDisplayTokens } from '../../lib/visualizer-text-utils'
import { CueTimePill } from './cue-time-pill'
import { getNeighborCueText, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

export function ClassicStage({
  songId,
  cues,
  activeIndex,
  audioTime,
  lineStart,
  lineEnd,
  duration,
  isPlaying,
  tracks,
  onSeek,
}: VisualizerStageProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const safeIndex = activeIndex >= 0 ? activeIndex : 0
  const activeCue = cues[safeIndex]
  const prevCue = safeIndex > 0 ? cues[safeIndex - 1] : undefined
  const nextCue = cues[safeIndex + 1]
  const tokens = useMemo(
    () => (activeCue ? splitDisplayTokens(activeCue.original) : []),
    [activeCue],
  )

  const activeTokenIdx = useSmoothLineProgress(
    stageRef,
    audioTime,
    lineStart,
    lineEnd,
    isPlaying,
    activeIndex >= 0,
    Math.max(1, tokens.length),
  )

  if (!activeCue) return null
  const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(activeCue, tracks)

  return (
    <div
      ref={stageRef}
      className="flex w-full max-w-4xl flex-col items-center gap-7 px-3 text-center"
    >
      {prevCue ? (
        <button
          type="button"
          disabled={!duration || prevCue.time > duration}
          onClick={() => onSeek(prevCue.time)}
          className="group/cue text-foreground/30 hover:text-foreground/80 inline-flex max-w-3xl cursor-pointer items-center gap-2 text-sm font-medium transition-colors sm:text-base"
        >
          <span className="truncate">{getNeighborCueText(prevCue, tracks)}</span>
          {duration && prevCue.time <= duration ? <CueTimePill time={prevCue.time} /> : null}
        </button>
      ) : (
        <div className="h-7" aria-hidden="true" />
      )}

      <div className="relative flex min-h-40 w-full items-center justify-center sm:min-h-48">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`classic-${songId}-${activeCue.time}-${safeIndex}`}
            initial={{ opacity: 0, y: 20, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -18, filter: 'blur(8px)' }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="w-full space-y-3"
          >
            {hasRomaji ? (
              <p className="text-foreground/65 text-sm font-medium tracking-wide sm:text-base">
                {activeCue.romaji}
              </p>
            ) : null}

            {renderOriginal ? (
              <p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-3xl leading-snug font-bold tracking-tight sm:text-5xl">
                {tokens.map((token, idx) => {
                  const isActive = idx === activeTokenIdx
                  const isPassed = idx < activeTokenIdx
                  const tiltDeg = (seededUnit(safeIndex + 1, idx + 3) - 0.5) * 9
                  return (
                    <motion.span
                      key={`${idx}-${token}`}
                      animate={{
                        y: isActive ? -6 : isPassed ? -1 : 2,
                        rotate: isActive ? tiltDeg : 0,
                        scale: isActive ? 1.08 : 1,
                        opacity: isActive ? 1 : isPassed ? 0.9 : 0.34,
                      }}
                      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                      className={cn(
                        'inline-block',
                        isActive && 'drop-shadow-[0_0_24px_rgba(96,165,250,0.55)]',
                      )}
                    >
                      {token}
                    </motion.span>
                  )
                })}
              </p>
            ) : null}

            {hasTranslation ? (
              <p
                className={cn(
                  'leading-relaxed text-balance',
                  renderOriginal
                    ? 'text-foreground/75 text-base font-medium sm:text-2xl'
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
          className="group/cue text-foreground/45 hover:text-foreground/85 inline-flex max-w-3xl cursor-pointer items-center gap-2 text-sm font-medium transition-colors sm:text-base"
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
