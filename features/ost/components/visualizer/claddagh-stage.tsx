'use client'

import { AnimatePresence, motion } from 'motion/react'
import { useRef } from 'react'

import { useSmoothLineProgress } from '../../hooks/use-smooth-line-progress'
import { CueTimePill } from './cue-time-pill'
import { buildSweepTextStyle, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

/** 真实倾斜 3D 椭圆轨道采样：cos(θ) 决定纵深与水平偏弧，sin(θ) 决定沿椭圆环的高低位置 */
const ORBIT_SLOTS = [-2, -1, 0, 1, 2] as const

function orbitPose(offset: number) {
  const theta = offset * 0.62
  const depth = Math.cos(theta) // 1 在正前景，越小越靠后景
  const tilt = -0.24
  const rx = 180
  const ry = 148
  const rawX = (1 - depth) * rx * (offset >= 0 ? 0.65 : -0.65)
  const rawY = Math.sin(theta) * ry
  const x = rawX * Math.cos(tilt) - rawY * Math.sin(tilt)
  const y = rawX * Math.sin(tilt) + rawY * Math.cos(tilt)
  return {
    x,
    y,
    scale: offset === 0 ? 1.04 : 0.62 + depth * 0.3,
    opacity: offset === 0 ? 1 : Math.max(0.16, depth * 0.62 - Math.abs(offset) * 0.08),
    blur: offset === 0 ? 0 : Math.abs(offset) === 1 ? 1.4 : 3.8,
    rotate: offset * -3.5,
  }
}

export function CladdaghStage({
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

  return (
    <div
      ref={stageRef}
      className="relative flex h-80 w-full max-w-5xl items-center justify-center sm:h-96"
    >
      <AnimatePresence initial={false}>
        {ORBIT_SLOTS.map((offset) => {
          const realIndex = safeIndex + offset
          const cue = cues[realIndex]
          if (!cue) return null

          const isCurrent = offset === 0
          const disabled = !duration || cue.time > duration
          const pose = orbitPose(offset)
          const exitPose = orbitPose(offset <= 0 ? -3 : 3)
          const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(cue, tracks)

          return (
            <motion.button
              key={`claddagh-${songId}-${realIndex}-${cue.time}`}
              type="button"
              disabled={disabled}
              onClick={() => onSeek(cue.time)}
              initial={{ opacity: 0, x: exitPose.x, y: exitPose.y, scale: 0.6 }}
              animate={{
                x: pose.x,
                y: pose.y,
                scale: pose.scale,
                opacity: pose.opacity,
                rotate: pose.rotate,
              }}
              exit={{ opacity: 0, x: exitPose.x, y: exitPose.y, scale: 0.6 }}
              style={{ filter: `blur(${pose.blur}px)` }}
              transition={{ type: 'spring', stiffness: 185, damping: 26, mass: 0.9 }}
              className={cn(
                'group/cue absolute flex max-w-2xl cursor-pointer flex-col items-center gap-1.5 rounded-2xl px-4 py-1 text-center transition-[filter] hover:!opacity-95 hover:!blur-none disabled:cursor-default',
                isCurrent && 'z-10',
              )}
            >
              {hasRomaji && isCurrent ? (
                <span className="text-foreground/65 text-xs font-medium tracking-wider sm:text-sm">
                  {cue.romaji}
                </span>
              ) : null}

              <span
                className={cn(
                  'inline-flex flex-wrap items-center justify-center gap-2 leading-snug tracking-tight text-balance',
                  isCurrent
                    ? 'text-foreground text-2xl font-bold drop-shadow-[0_0_24px_rgba(45,212,191,0.4)] sm:text-5xl'
                    : 'text-foreground/85 text-base font-medium sm:text-2xl',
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
                <span className="text-foreground/75 text-sm font-medium text-balance sm:text-xl">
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
