'use client'

import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useRef } from 'react'

import { useSmoothLineProgress } from '../../hooks/use-smooth-line-progress'
import { splitDisplayTokens } from '../../lib/visualizer-text-utils'
import { CueTimePill } from './cue-time-pill'
import { getNeighborCueText, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

function LumiereViewfinderFrame() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-6 z-0 sm:inset-10">
      {/* 四角香槟金光学取景括号 */}
      <span className="absolute top-0 left-0 h-6 w-6 border-t border-l border-amber-200/45 sm:h-8 sm:w-8" />
      <span className="absolute top-0 right-0 h-6 w-6 border-t border-r border-amber-200/45 sm:h-8 sm:w-8" />
      <span className="absolute bottom-0 left-0 h-6 w-6 border-b border-l border-amber-200/45 sm:h-8 sm:w-8" />
      <span className="absolute right-0 bottom-0 h-6 w-6 border-r border-b border-amber-200/45 sm:h-8 sm:w-8" />

      {/* 顶边对焦虚线 */}
      <div className="absolute inset-x-0 top-0 hidden justify-center gap-12 sm:flex">
        <div className="flex gap-1.5">
          {[0, 1, 2, 3].map((k) => (
            <span key={k} className="h-px w-2 bg-amber-200/35" />
          ))}
        </div>
        <div className="flex gap-1.5">
          {[0, 1, 2, 3].map((k) => (
            <span key={k} className="h-px w-2 bg-amber-200/35" />
          ))}
        </div>
      </div>

      {/* 左右中点对位十字 */}
      {(['left-0', 'right-0'] as const).map((side) => (
        <div key={side} className={`absolute top-1/2 hidden -translate-y-1/2 sm:block ${side}`}>
          <span className="block size-2.5 rounded-full border border-amber-200/35" />
        </div>
      ))}
    </div>
  )
}

export function LumiereStage({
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

  const litIndex = useSmoothLineProgress(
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
      className="relative flex w-full max-w-4xl flex-col items-center gap-7 px-4 text-center text-amber-50"
    >
      <LumiereViewfinderFrame />

      {prevCue ? (
        <button
          type="button"
          disabled={!duration || prevCue.time > duration}
          onClick={() => onSeek(prevCue.time)}
          className="group/cue inline-flex max-w-3xl cursor-pointer items-center gap-2 text-sm font-medium text-amber-100/25 transition-colors hover:text-amber-100/75 sm:text-base"
        >
          <span className="truncate">{getNeighborCueText(prevCue, tracks)}</span>
          {duration && prevCue.time <= duration ? <CueTimePill time={prevCue.time} /> : null}
        </button>
      ) : (
        <div className="h-6" aria-hidden="true" />
      )}

      {/* 重叠柔焦交接舞台：无空白断层 */}
      <div className="relative flex min-h-40 w-full items-center justify-center sm:min-h-48">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`lumiere-${songId}-${activeCue.time}-${safeIndex}`}
            initial={{ opacity: 0, filter: 'blur(10px)', scale: 1.03 }}
            animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
            exit={{ opacity: 0, filter: 'blur(10px)', scale: 1.03 }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            className="w-full space-y-3.5 px-2"
          >
            {hasRomaji ? (
              <p className="text-sm font-medium tracking-widest text-amber-100/65 sm:text-base">
                {activeCue.romaji}
              </p>
            ) : null}

            {renderOriginal ? (
              <p className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1 text-3xl leading-snug font-bold tracking-wide sm:text-5xl">
                {tokens.map((token, idx) => {
                  const isSpot = idx === litIndex
                  const isLit = idx <= litIndex
                  return (
                    <span
                      key={`${idx}-${token}`}
                      className={cn(
                        'inline-block transition-all duration-300',
                        isSpot
                          ? 'scale-105 text-amber-100 drop-shadow-[0_0_26px_rgba(253,230,138,0.85)]'
                          : isLit
                            ? 'text-amber-50/95 drop-shadow-[0_0_14px_rgba(251,191,36,0.45)]'
                            : 'text-amber-100/24',
                      )}
                    >
                      {token}
                    </span>
                  )
                })}
              </p>
            ) : null}

            <div className="mx-auto h-px w-32 overflow-hidden rounded-full bg-amber-100/15 sm:w-48">
              <div
                style={{ width: 'var(--line-progress, 0%)' }}
                className="h-full rounded-full bg-gradient-to-r from-amber-200 via-amber-300 to-sky-200"
              />
            </div>

            {hasTranslation ? (
              <p
                className={cn(
                  'leading-relaxed text-balance text-amber-50/80',
                  renderOriginal
                    ? 'text-base font-medium sm:text-2xl'
                    : 'text-3xl font-bold sm:text-5xl',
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
          className="group/cue inline-flex max-w-3xl cursor-pointer items-center gap-2 text-sm font-medium text-amber-100/40 transition-colors hover:text-amber-100/85 sm:text-base"
        >
          <span className="truncate">{getNeighborCueText(nextCue, tracks)}</span>
          {duration && nextCue.time <= duration ? <CueTimePill time={nextCue.time} /> : null}
        </button>
      ) : (
        <div className="h-6" aria-hidden="true" />
      )}
    </div>
  )
}
