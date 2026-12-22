'use client'

import { AnimatePresence, motion } from 'motion/react'
import { useRef } from 'react'

import { useSmoothLineProgress } from '../../hooks/use-smooth-line-progress'
import { CueTimePill } from './cue-time-pill'
import { getNeighborCueText, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

export function TuneStage({
  songId,
  songName,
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

  useSmoothLineProgress(stageRef, audioTime, lineStart, lineEnd, isPlaying, activeIndex >= 0)

  if (!activeCue) return null
  const nextCue = cues[safeIndex + 1]
  const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(activeCue, tracks)

  return (
    <div
      ref={stageRef}
      className="mx-auto flex w-full max-w-5xl flex-col items-center gap-5 px-4 pb-28 sm:pb-36"
    >
      <div className="text-muted-foreground flex items-center gap-2 text-xs tracking-widest uppercase tabular-nums">
        <span>♪ {songName}</span>
        <span>·</span>
        <span>
          {String(safeIndex + 1).padStart(2, '0')}/{String(cues.length).padStart(2, '0')}
        </span>
      </div>

      {/* 60fps 硬件加速平滑漂移横幅（零 4fps 阶梯抖动） */}
      <div className="relative flex min-h-32 w-full items-center justify-center overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`tune-${songId}-${activeCue.time}-${safeIndex}`}
            initial={{ opacity: 0, x: 48 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -48 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="flex w-full justify-center"
          >
            <div
              style={{
                transform: 'translate3d(calc((0.5 - var(--line-progress-unit, 0.5)) * 72px), 0, 0)',
              }}
              className="bg-background/75 border-foreground/20 max-w-3xl space-y-2 rounded-lg border-2 border-dashed px-6 py-4 text-center shadow-lg backdrop-blur-xs will-change-transform"
            >
              {hasRomaji ? (
                <p className="text-muted-foreground text-xs font-medium tracking-wider sm:text-sm">
                  {activeCue.romaji}
                </p>
              ) : null}

              {renderOriginal ? (
                <p className="text-foreground text-2xl leading-snug font-bold tracking-wider text-balance sm:text-4xl">
                  {activeCue.original}
                </p>
              ) : null}

              {hasTranslation ? (
                <p
                  className={cn(
                    'text-balance',
                    renderOriginal
                      ? 'text-foreground/75 text-sm font-medium sm:text-lg'
                      : 'text-foreground text-2xl font-bold sm:text-4xl',
                  )}
                >
                  {activeCue.translation}
                </p>
              ) : null}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {nextCue ? (
        <button
          type="button"
          disabled={!duration || nextCue.time > duration}
          onClick={() => onSeek(nextCue.time)}
          className="group/cue text-foreground/45 hover:text-foreground/85 inline-flex max-w-2xl cursor-pointer items-center gap-2 text-xs font-medium transition-colors sm:text-sm"
        >
          <span className="truncate">{getNeighborCueText(nextCue, tracks)}</span>
          {duration && nextCue.time <= duration ? <CueTimePill time={nextCue.time} /> : null}
        </button>
      ) : null}
    </div>
  )
}
