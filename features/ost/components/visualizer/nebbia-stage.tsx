'use client'

import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useRef } from 'react'

import { useSmoothLineProgress } from '../../hooks/use-smooth-line-progress'
import { splitDisplayTokens } from '../../lib/visualizer-text-utils'
import { CueTimePill } from './cue-time-pill'
import { getNeighborCueText, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

export function NebbiaStage({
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

  const revealedIdx = useSmoothLineProgress(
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
      className="flex w-full max-w-4xl flex-col items-center gap-7 px-4 text-center text-slate-100"
    >
      {prevCue ? (
        <button
          type="button"
          disabled={!duration || prevCue.time > duration}
          onClick={() => onSeek(prevCue.time)}
          className="group/cue inline-flex max-w-3xl cursor-pointer items-center gap-2 text-sm font-medium text-slate-200/30 blur-[1.5px] transition-all hover:text-slate-100/80 hover:blur-none sm:text-base"
        >
          <span className="truncate">{getNeighborCueText(prevCue, tracks)}</span>
          {duration && prevCue.time <= duration ? <CueTimePill time={prevCue.time} /> : null}
        </button>
      ) : (
        <div className="h-7" aria-hidden="true" />
      )}

      {/* 雾窗逐字擦净书写效果：柔和重雾重叠交接 */}
      <div className="relative flex min-h-40 w-full items-center justify-center rounded-3xl border border-white/10 bg-slate-900/20 px-6 py-8 backdrop-blur-[2px] sm:min-h-48 sm:px-10">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`nebbia-${songId}-${activeCue.time}-${safeIndex}`}
            initial={{ opacity: 0, filter: 'blur(12px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, filter: 'blur(14px)' }}
            transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
            className="w-full space-y-3"
          >
            {hasRomaji ? (
              <p className="text-xs font-medium tracking-wider text-sky-100/65 sm:text-base">
                {activeCue.romaji}
              </p>
            ) : null}

            {renderOriginal ? (
              <p className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1 text-3xl leading-snug font-semibold tracking-wide sm:text-5xl">
                {tokens.map((token, idx) => {
                  const written = idx <= revealedIdx
                  return (
                    <span
                      key={`${idx}-${token}`}
                      className={cn(
                        'inline-block transition-all duration-300',
                        written
                          ? 'opacity-100 blur-none drop-shadow-[0_0_20px_rgba(147,197,253,0.55)]'
                          : 'opacity-20 blur-[4px]',
                      )}
                    >
                      {token}
                    </span>
                  )
                })}
              </p>
            ) : null}

            {hasTranslation ? (
              <p
                className={cn(
                  'leading-relaxed text-balance text-slate-100/80',
                  renderOriginal
                    ? 'text-base font-medium sm:text-xl'
                    : 'text-3xl font-semibold sm:text-5xl',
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
          className="group/cue inline-flex max-w-3xl cursor-pointer items-center gap-2 text-sm font-medium text-slate-200/45 transition-colors hover:text-slate-100/90 sm:text-base"
        >
          <span className="truncate">{getNeighborCueText(nextCue, tracks)}</span>
          {duration && nextCue.time <= duration ? <CueTimePill time={nextCue.time} /> : null}
        </button>
      ) : null}
    </div>
  )
}
