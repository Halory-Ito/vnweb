'use client'

import { Disc3 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useRef } from 'react'

import { useSmoothLineProgress } from '../../hooks/use-smooth-line-progress'
import { CueTimePill } from './cue-time-pill'
import { buildSweepTextStyle, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

const ARC_OFFSETS = [-2, -1, 0, 1, 2] as const

function pendoloArcPose(offset: number) {
  const angleRad = offset * 0.28
  const radius = 210
  return {
    x: (Math.cos(angleRad) - 1) * radius,
    y: Math.sin(angleRad) * radius,
    rotate: offset * 7.5,
    opacity: offset === 0 ? 1 : Math.abs(offset) === 1 ? 0.5 : 0.22,
  }
}

export function PendoloStage({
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

  return (
    <div
      ref={stageRef}
      className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-4 lg:grid-cols-12"
    >
      {/* 左侧表盘封面中轴：暂停时原地平滑停转，不回弹 */}
      <div className="flex justify-center lg:col-span-5">
        <div className="relative flex size-44 items-center justify-center sm:size-60">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-dashed border-amber-400/35"
          />
          <div
            style={{
              animationDuration: '32s',
              animationPlayState: isPlaying ? 'running' : 'paused',
            }}
            className="bg-muted/60 size-36 animate-spin overflow-hidden rounded-full border-2 border-amber-300/45 shadow-[0_0_48px_rgba(251,191,36,0.22)] sm:size-48"
          >
            {album?.cover ? (
              <img src={album.cover} alt={songName} className="size-full object-cover" />
            ) : (
              <div className="text-muted-foreground flex size-full items-center justify-center">
                <Disc3 className="size-16 opacity-40" aria-hidden="true" />
              </div>
            )}
          </div>
          <span
            aria-hidden="true"
            className="bg-background absolute size-3.5 rounded-full border-2 border-amber-400/75 shadow-sm"
          />
        </div>
      </div>

      {/* 右侧沿表盘圆弧棘轮推进的歌词 */}
      <div className="relative h-72 w-full sm:h-80 lg:col-span-7">
        <AnimatePresence initial={false}>
          {ARC_OFFSETS.map((offset) => {
            const realIndex = safeIndex + offset
            const cue = cues[realIndex]
            if (!cue) return null

            const isCurrent = offset === 0
            const disabled = !duration || cue.time > duration
            const pose = pendoloArcPose(offset)
            const exitPose = pendoloArcPose(offset <= 0 ? -3 : 3)
            const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(cue, tracks)

            return (
              <motion.button
                key={`pendolo-${songId}-${realIndex}-${cue.time}`}
                type="button"
                disabled={disabled}
                onClick={() => onSeek(cue.time)}
                initial={{ opacity: 0, x: exitPose.x, y: exitPose.y, rotate: exitPose.rotate }}
                animate={pose}
                exit={{ opacity: 0, x: exitPose.x, y: exitPose.y, rotate: exitPose.rotate }}
                transition={{ type: 'spring', stiffness: 250, damping: 23, mass: 0.85 }}
                className={cn(
                  'group/cue absolute inset-x-0 top-1/2 flex origin-left -translate-y-1/2 cursor-pointer flex-col items-center gap-1 rounded-xl px-3 py-1 text-center hover:!opacity-95 disabled:cursor-default lg:items-start lg:text-left',
                  isCurrent && 'z-10',
                )}
              >
                {hasRomaji && isCurrent ? (
                  <span className="text-foreground/65 text-xs font-medium sm:text-sm">
                    {cue.romaji}
                  </span>
                ) : null}

                <span
                  className={cn(
                    'inline-flex flex-wrap items-center justify-center gap-2 leading-snug tracking-tight text-balance lg:justify-start',
                    isCurrent
                      ? 'text-foreground text-2xl font-bold sm:text-4xl'
                      : 'text-foreground/80 text-base font-medium sm:text-xl',
                  )}
                >
                  <span className="text-xs font-semibold text-amber-500/80 tabular-nums dark:text-amber-300/80">
                    {String(realIndex + 1).padStart(2, '0')}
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
                  <span className="text-foreground/75 text-sm font-medium sm:text-lg">
                    {cue.translation}
                  </span>
                ) : null}
              </motion.button>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}
