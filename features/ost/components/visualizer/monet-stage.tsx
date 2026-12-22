'use client'

import { Disc3 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useRef } from 'react'

import { useSmoothLineProgress } from '../../hooks/use-smooth-line-progress'
import { CueTimePill } from './cue-time-pill'
import { buildSweepTextStyle, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

const RAIL_OFFSETS = [-2, -1, 0, 1, 2] as const
const TRACK_Y: Record<number, number> = {
  [-2]: -128,
  [-1]: -70,
  [0]: 0,
  [1]: 76,
  [2]: 134,
}

export function MonetStage({
  songId,
  songName,
  album,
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
      className="mx-auto flex w-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-8 lg:gap-12"
    >
      {/* 左栏：Folia 莫奈海报刊头 + 固定轨道弹簧歌词栏 */}
      <div className="flex min-w-0 flex-1 flex-col items-center text-center lg:items-start lg:text-left">
        <div className="mb-4 flex flex-col items-center space-y-1.5 lg:items-start">
          {album?.name ? (
            <p className="text-foreground/80 max-w-md truncate text-sm italic sm:text-base">
              {album.name}
            </p>
          ) : null}
          <span
            aria-hidden="true"
            className="from-foreground/60 h-10 w-px rounded-full bg-gradient-to-b to-transparent"
          />
          <h2 className="text-foreground line-clamp-2 max-w-xl text-2xl leading-[1.08] font-semibold tracking-tight sm:text-3xl">
            {songName}
          </h2>
        </div>

        {/* 固定轨道歌词滚动区（零回流跳动） */}
        <div className="relative h-72 w-full max-w-2xl overflow-visible sm:h-80">
          <AnimatePresence initial={false}>
            {RAIL_OFFSETS.map((offset) => {
              const realIndex = safeIndex + offset
              const cue = cues[realIndex]
              if (!cue) return null

              const isCurrent = offset === 0
              const dist = Math.abs(offset)
              const disabled = !duration || cue.time > duration
              const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(cue, tracks)

              return (
                <motion.button
                  key={`monet-${songId}-${realIndex}-${cue.time}`}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSeek(cue.time)}
                  initial={{ opacity: 0, y: TRACK_Y[offset] + (offset >= 0 ? 36 : -36) }}
                  animate={{
                    opacity: isCurrent ? 1 : dist === 1 ? 0.44 : 0.2,
                    y: TRACK_Y[offset],
                    scale: isCurrent ? 1 : dist === 1 ? 0.92 : 0.85,
                  }}
                  exit={{ opacity: 0, y: offset <= 0 ? -168 : 172 }}
                  transition={{ type: 'spring', stiffness: 210, damping: 28, mass: 0.9 }}
                  className={cn(
                    'group/cue absolute inset-x-0 top-1/2 flex -translate-y-1/2 cursor-pointer flex-col items-center gap-1 rounded-xl py-1 text-center transition-opacity hover:!opacity-95 disabled:cursor-default lg:origin-left lg:items-start lg:text-left',
                    isCurrent && 'z-10',
                  )}
                >
                  {hasRomaji && isCurrent ? (
                    <span className="text-foreground/65 text-xs font-medium tracking-wide sm:text-sm">
                      {cue.romaji}
                    </span>
                  ) : null}

                  <span
                    className={cn(
                      'inline-flex flex-wrap items-center justify-center gap-2 leading-snug tracking-tight text-balance lg:justify-start',
                      isCurrent
                        ? 'text-foreground text-2xl font-bold sm:text-4xl'
                        : 'text-foreground/85 truncate text-base font-medium sm:text-xl',
                    )}
                  >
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
      </div>

      {/* 右栏：莫奈悬浮肖像画框 */}
      <div className="hidden shrink-0 items-center justify-end lg:flex">
        <motion.div
          animate={{
            y: isPlaying ? [-4, 4, -4] : 0,
            scale: isPlaying ? 1 : 0.96,
          }}
          transition={
            isPlaying
              ? {
                  y: { repeat: Infinity, duration: 7.5, ease: 'easeInOut' },
                  scale: { duration: 0.6 },
                }
              : { duration: 0.5 }
          }
          className="bg-muted/40 border-foreground/15 aspect-square w-[clamp(240px,26vw,360px)] overflow-hidden rounded-2xl border shadow-[0_32px_80px_-20px_rgba(0,0,0,0.48)]"
        >
          {album?.cover ? (
            <img src={album.cover} alt={songName} className="size-full object-cover" />
          ) : (
            <div className="text-muted-foreground flex size-full items-center justify-center">
              <Disc3 className="size-16 opacity-35" aria-hidden="true" />
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
