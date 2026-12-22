'use client'

import { AnimatePresence, motion } from 'motion/react'
import { useRef } from 'react'

import { useSmoothLineProgress } from '../../hooks/use-smooth-line-progress'
import { CueTimePill } from './cue-time-pill'
import { getNeighborCueText, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

export function DioramaStage({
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

  useSmoothLineProgress(stageRef, audioTime, lineStart, lineEnd, isPlaying, activeIndex >= 0)

  if (!activeCue) return null

  const prevCue = safeIndex > 0 ? cues[safeIndex - 1] : undefined
  const nextCue = cues[safeIndex + 1]
  const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(activeCue, tracks)
  const mainText = renderOriginal
    ? activeCue.original
    : hasTranslation
      ? activeCue.translation
      : (activeCue.romaji ?? activeCue.original)

  return (
    <div
      ref={stageRef}
      style={{ perspective: '900px' }}
      className="flex w-full max-w-4xl flex-col items-center gap-6 px-4 text-center"
    >
      {prevCue ? (
        <button
          type="button"
          disabled={!duration || prevCue.time > duration}
          onClick={() => onSeek(prevCue.time)}
          className="group/cue text-foreground/28 hover:text-foreground/75 inline-flex max-w-3xl cursor-pointer items-center gap-2 text-sm font-medium transition-opacity sm:text-base"
        >
          <span className="truncate">{getNeighborCueText(prevCue, tracks)}</span>
          {duration && prevCue.time <= duration ? <CueTimePill time={prevCue.time} /> : null}
        </button>
      ) : (
        <div className="h-6" aria-hidden="true" />
      )}

      <div className="relative flex min-h-44 w-full flex-col items-center justify-center sm:min-h-56">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`diorama-${songId}-${activeCue.time}-${safeIndex}`}
            initial={{ opacity: 0, scale: 0.9, filter: 'blur(8px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 1.08, filter: 'blur(8px)' }}
            transition={{ duration: 0.46, ease: [0.16, 1, 0.3, 1] }}
            className="flex w-full flex-col items-center"
          >
            <div
              style={{
                transform:
                  'rotateX(4deg) rotateY(calc((var(--line-progress-unit, 0.5) - 0.5) * 10deg))',
              }}
              className="flex w-full flex-col items-center will-change-transform"
            >
              {hasRomaji ? (
                <p className="text-foreground/65 mb-2 text-xs font-medium tracking-widest sm:text-sm">
                  {activeCue.romaji}
                </p>
              ) : null}

              <p className="text-foreground text-3xl leading-snug font-bold tracking-wider text-balance drop-shadow-[0_0_24px_rgba(56,189,248,0.38)] sm:text-5xl">
                {mainText}
              </p>

              {/* 水镜倒影 */}
              <p
                aria-hidden="true"
                style={{
                  maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.42), transparent 82%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.42), transparent 82%)',
                }}
                className="text-foreground/50 pointer-events-none mt-1 -scale-y-75 text-3xl leading-none font-bold tracking-wider text-balance blur-[1.2px] select-none sm:text-5xl"
              >
                {mainText}
              </p>

              {hasTranslation && renderOriginal ? (
                <p className="text-foreground/80 mt-2 text-base font-medium text-balance sm:text-xl">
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
          className={cn(
            'group/cue text-foreground/42 hover:text-foreground/85 inline-flex max-w-3xl cursor-pointer items-center gap-2 text-sm font-medium transition-opacity sm:text-base',
          )}
        >
          <span className="truncate">{getNeighborCueText(nextCue, tracks)}</span>
          {duration && nextCue.time <= duration ? <CueTimePill time={nextCue.time} /> : null}
        </button>
      ) : null}
    </div>
  )
}
