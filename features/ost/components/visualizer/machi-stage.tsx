'use client'

import { AnimatePresence, motion } from 'motion/react'
import { useRef } from 'react'

import { useSmoothLineProgress } from '../../hooks/use-smooth-line-progress'
import { formatPlayerTime } from '../../lib/play-mode'
import { CueTimePill } from './cue-time-pill'
import { getNeighborCueText, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

export function MachiStage({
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
      className="mx-auto flex w-full max-w-4xl flex-col items-center gap-5 px-4 text-slate-100"
    >
      {/* 街角霓虹 LED 歌词大屏 */}
      <div className="relative w-full overflow-hidden rounded-2xl border border-cyan-400/35 bg-slate-950/75 p-6 shadow-[0_0_60px_rgba(34,211,238,0.18),inset_0_0_24px_rgba(236,72,153,0.14)] backdrop-blur-md sm:p-9">
        <div
          aria-hidden="true"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 4px)',
          }}
          className="pointer-events-none absolute inset-0"
        />

        <div className="relative z-10 mb-5 flex items-center justify-between border-b border-cyan-300/20 pb-2.5 text-xs tracking-widest uppercase tabular-nums">
          <span className="truncate text-pink-300/90">LIVE · {songName}</span>
          <span className="text-cyan-300/85">
            {formatPlayerTime(activeCue.time)} / {String(safeIndex + 1).padStart(2, '0')}
          </span>
        </div>

        <div className="relative z-10 flex min-h-36 items-center justify-center text-center sm:min-h-44">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={`machi-${songId}-${activeCue.time}-${safeIndex}`}
              initial={{ opacity: 0, x: -12, filter: 'blur(4px)' }}
              animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, x: 12, filter: 'blur(4px)' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="w-full space-y-3"
            >
              {hasRomaji ? (
                <p className="text-xs font-medium tracking-wider text-cyan-200/75 sm:text-sm">
                  {activeCue.romaji}
                </p>
              ) : null}

              {renderOriginal ? (
                <p
                  style={{
                    backgroundImage:
                      'linear-gradient(90deg, #67e8f9 0%, #f9a8d4 var(--line-progress, 0%), rgba(226,232,240,0.32) calc(var(--line-progress, 0%) + 10%))',
                    WebkitBackgroundClip: 'text',
                    backgroundClip: 'text',
                    color: 'transparent',
                  }}
                  className="text-3xl leading-snug font-bold tracking-wide text-balance drop-shadow-[0_0_20px_rgba(34,211,238,0.45)] sm:text-5xl"
                >
                  {activeCue.original}
                </p>
              ) : null}

              {hasTranslation ? (
                <p
                  className={cn(
                    'text-balance text-slate-100/85',
                    renderOriginal
                      ? 'text-base font-medium sm:text-xl'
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
          <div className="relative z-10 mt-5 flex items-center justify-between border-t border-pink-400/20 pt-2.5 text-xs">
            <span className="shrink-0 text-amber-300/80">NEXT ▸</span>
            <button
              type="button"
              disabled={!duration || nextCue.time > duration}
              onClick={() => onSeek(nextCue.time)}
              className="group/cue ml-3 inline-flex min-w-0 cursor-pointer items-center gap-2 text-slate-200/70 transition-colors hover:text-cyan-200"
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
