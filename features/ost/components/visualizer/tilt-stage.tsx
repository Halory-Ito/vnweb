'use client'

import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useRef } from 'react'

import { useSmoothLineProgress } from '../../hooks/use-smooth-line-progress'
import { splitTiltSegments } from '../../lib/visualizer-text-utils'
import { CueTimePill } from './cue-time-pill'
import { getNeighborCueText, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

const ALIGN_MAP = {
  left: 'self-start text-left',
  center: 'self-center text-center',
  right: 'self-end text-right',
} as const

export function TiltStage({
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
  const nextCue = cues[safeIndex + 1]
  const segments = useMemo(
    () => (activeCue ? splitTiltSegments(activeCue.original, safeIndex + songId) : []),
    [activeCue, safeIndex, songId],
  )

  const activeSegIdx = useSmoothLineProgress(
    stageRef,
    audioTime,
    lineStart,
    lineEnd,
    isPlaying,
    activeIndex >= 0,
    Math.max(1, segments.length),
  )

  if (!activeCue) return null
  const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(activeCue, tracks)
  const segCount = Math.max(1, segments.length)

  return (
    <div ref={stageRef} className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 px-4">
      <div className="relative flex min-h-48 w-full flex-col justify-center sm:min-h-56">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`tilt-${songId}-${activeCue.time}-${safeIndex}`}
            initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -16, filter: 'blur(6px)' }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="flex w-full flex-col gap-3.5"
          >
            {hasRomaji ? (
              <p className="text-foreground/60 self-center text-xs font-medium tracking-wider sm:text-sm">
                {activeCue.romaji}
              </p>
            ) : null}

            {renderOriginal
              ? segments.map((seg, idx) => {
                  const isActive = idx === activeSegIdx
                  const isPassed = idx < activeSegIdx
                  const segStartPct = (idx / segCount) * 100
                  const sweepExpr = `clamp(0%, calc((var(--line-progress, 0%) - ${segStartPct.toFixed(1)}%) * ${segCount}), 100%)`
                  return (
                    <motion.div
                      key={`${idx}-${seg.text}`}
                      animate={{
                        opacity: isActive || isPassed ? 1 : 0.34,
                        x: seg.isTilt ? (idx % 2 === 0 ? 10 : -10) : 0,
                      }}
                      transition={{ duration: 0.34, ease: 'easeOut' }}
                      className={cn(
                        'max-w-full',
                        ALIGN_MAP[seg.align],
                        seg.isTilt && '-skew-x-10 italic',
                      )}
                    >
                      <p
                        style={{
                          backgroundImage: `linear-gradient(90deg, var(--foreground) 0%, var(--foreground) ${sweepExpr}, color-mix(in oklch, var(--foreground) 26%, transparent) calc(${sweepExpr} + 12%))`,
                          WebkitBackgroundClip: 'text',
                          backgroundClip: 'text',
                          color: 'transparent',
                        }}
                        className={cn(
                          'leading-tight font-bold tracking-tight text-balance',
                          seg.isTilt ? 'text-3xl sm:text-5xl' : 'text-2xl sm:text-4xl',
                          isActive && 'drop-shadow-[0_0_18px_rgba(251,146,60,0.34)]',
                        )}
                      >
                        {seg.text}
                      </p>
                    </motion.div>
                  )
                })
              : null}

            {hasTranslation ? (
              <p
                className={cn(
                  'mt-1 self-center text-center leading-relaxed text-balance',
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
        <button
          type="button"
          disabled={!duration || nextCue.time > duration}
          onClick={() => onSeek(nextCue.time)}
          className="group/cue text-foreground/40 hover:text-foreground/85 inline-flex max-w-3xl cursor-pointer items-center gap-2 text-sm font-medium transition-colors sm:text-base"
        >
          <span className="truncate">{getNeighborCueText(nextCue, tracks)}</span>
          {duration && nextCue.time <= duration ? <CueTimePill time={nextCue.time} /> : null}
        </button>
      ) : null}
    </div>
  )
}
