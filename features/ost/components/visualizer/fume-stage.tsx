'use client'

import { AnimatePresence, motion } from 'motion/react'
import { useRef } from 'react'

import { useSmoothLineProgress } from '../../hooks/use-smooth-line-progress'
import { CueTimePill } from './cue-time-pill'
import { buildSweepTextStyle, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

const WALL_OFFSETS = [-3, -2, -1, 0, 1, 2, 3] as const
const ROW_STEP_PX = 68

const ALIGN_CLASSES = [
  'sm:items-start sm:text-left sm:pl-4',
  'sm:items-center sm:text-center',
  'sm:items-end sm:text-right sm:pr-4',
] as const

const PRINT_MARKS = ['//', '·', '¶'] as const

export function FumeStage({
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

  useSmoothLineProgress(stageRef, audioTime, lineStart, lineEnd, isPlaying, activeIndex >= 0)

  if (cues.length === 0) return null

  return (
    <div
      ref={stageRef}
      style={{
        maskImage:
          'linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)',
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)',
      }}
      className="relative h-[62vh] min-h-80 w-full max-w-5xl overflow-hidden px-4"
    >
      {/* 满屏文章墙连续镜头推移：固定相对纵坐标弹簧平滑追踪当前句 */}
      <AnimatePresence initial={false}>
        {WALL_OFFSETS.map((offset) => {
          const realIndex = safeIndex + offset
          const cue = cues[realIndex]
          if (!cue) return null

          const isCurrent = offset === 0
          const isPassed = offset < 0
          const dist = Math.abs(offset)
          const disabled = !duration || cue.time > duration
          const alignIdx = realIndex % 3
          const yPos = offset * ROW_STEP_PX + (offset > 0 ? 18 : offset < 0 ? -18 : 0)
          const opacity = isCurrent
            ? 1
            : isPassed
              ? Math.max(0.12, 0.42 - dist * 0.1)
              : Math.max(0.1, 0.36 - dist * 0.09)
          const blurPx = isCurrent ? 0 : dist === 1 ? 1.2 : dist === 2 ? 2.8 : 4.6
          const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(cue, tracks)

          return (
            <motion.button
              key={`fume-${songId}-${realIndex}-${cue.time}`}
              type="button"
              disabled={disabled}
              onClick={() => onSeek(cue.time)}
              initial={{ opacity: 0, y: yPos + (offset >= 0 ? 50 : -50), scale: 0.9 }}
              animate={{
                opacity,
                y: yPos,
                scale: isCurrent ? 1.04 : Math.max(0.82, 0.96 - dist * 0.05),
              }}
              exit={{ opacity: 0, y: offset <= 0 ? -260 : 260, scale: 0.84 }}
              transition={{ type: 'spring', stiffness: 170, damping: 26, mass: 0.95 }}
              style={{ filter: `blur(${blurPx}px)` }}
              className={cn(
                'group/cue absolute inset-x-0 top-1/2 flex -translate-y-1/2 cursor-pointer flex-col items-center gap-1 rounded-2xl px-4 py-1 text-center transition-[filter,opacity] duration-200 hover:!opacity-95 hover:!blur-none disabled:cursor-default',
                ALIGN_CLASSES[alignIdx],
                isCurrent && 'z-10',
              )}
            >
              {hasRomaji && isCurrent ? (
                <span className="text-foreground/60 text-xs font-medium tracking-wider sm:text-sm">
                  {cue.romaji}
                </span>
              ) : null}

              <span
                className={cn(
                  'inline-flex max-w-3xl flex-wrap items-center justify-center gap-2 leading-snug tracking-wide text-balance',
                  alignIdx === 0
                    ? 'sm:justify-start'
                    : alignIdx === 2
                      ? 'sm:justify-end'
                      : 'sm:justify-center',
                  isCurrent
                    ? 'text-foreground text-2xl font-bold sm:text-5xl'
                    : 'text-foreground/80 text-base font-medium sm:text-2xl',
                )}
              >
                <span className="text-foreground/35 text-xs font-normal select-none">
                  {PRINT_MARKS[alignIdx]}
                </span>
                <span style={isCurrent && renderOriginal ? buildSweepTextStyle() : undefined}>
                  {renderOriginal
                    ? cue.original
                    : hasTranslation
                      ? cue.translation
                      : (cue.romaji ?? cue.original)}
                </span>
                {!disabled ? <CueTimePill time={cue.time} /> : null}
              </span>

              {hasTranslation && renderOriginal && isCurrent ? (
                <span className="text-foreground/75 text-sm font-medium text-balance sm:text-lg">
                  {cue.translation}
                </span>
              ) : null}
            </motion.button>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
