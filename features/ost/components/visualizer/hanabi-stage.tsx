'use client'

import { Sparkles } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useRef } from 'react'

import { useSmoothLineProgress } from '../../hooks/use-smooth-line-progress'
import { splitDisplayTokens } from '../../lib/visualizer-text-utils'
import { CueTimePill } from './cue-time-pill'
import { getNeighborCueText, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

/** Folia 花火调色板：高饱和平涂糖果色块 × 深梅紫 #2b1f3d / 纯白字色 */
const HANABI_PALETTES = [
  { bg: 'bg-[#ff7eb3] text-[#2b1f3d]', badge: 'bg-[#fde047] text-[#2b1f3d]', tilt: -1.8 },
  { bg: 'bg-[#38bdf8] text-[#2b1f3d]', badge: 'bg-[#fb7185] text-white', tilt: 1.6 },
  { bg: 'bg-[#fbbf24] text-[#2b1f3d]', badge: 'bg-[#c084fc] text-white', tilt: -1.2 },
  { bg: 'bg-[#c084fc] text-white', badge: 'bg-[#34d399] text-[#2b1f3d]', tilt: 1.9 },
] as const

export function HanabiStage({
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
  const nextCue = cues[safeIndex + 1]
  const tokens = useMemo(
    () => (activeCue ? splitDisplayTokens(activeCue.original) : []),
    [activeCue],
  )

  const activeTokenIdx = useSmoothLineProgress(
    stageRef,
    audioTime,
    lineStart,
    lineEnd,
    isPlaying,
    activeIndex >= 0,
    Math.max(1, tokens.length),
  )

  if (!activeCue) return null
  const style = HANABI_PALETTES[safeIndex % HANABI_PALETTES.length]
  const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(activeCue, tracks)

  return (
    <div
      ref={stageRef}
      className="relative mx-auto flex w-full max-w-5xl flex-col items-center gap-6 px-4 text-slate-100"
    >
      {/* 左侧胶片拼贴饰条 */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-20 bottom-24 left-4 hidden w-4 flex-col justify-between opacity-30 sm:flex"
      >
        {Array.from({ length: 10 }, (_, idx) => (
          <span key={idx} className="h-3 w-full rounded-[2px] border border-pink-200/70" />
        ))}
      </div>

      {/* 世界持续上升切镜：旧句向上飞出、新句由下升起 */}
      <div className="relative flex min-h-56 w-full items-center justify-center sm:min-h-64">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`hanabi-${songId}-${activeCue.time}-${safeIndex}`}
            initial={{ opacity: 0, y: 56, rotate: style.tilt * 1.4, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, rotate: style.tilt, scale: 1 }}
            exit={{ opacity: 0, y: -62, rotate: -style.tilt * 1.4, scale: 0.96 }}
            transition={{ duration: 0.46, ease: [0.16, 1, 0.3, 1] }}
            className="flex max-w-3xl flex-col items-center gap-3 text-center"
          >
            {/* 日系拼贴贴纸编号条 */}
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-md border-2 border-white px-2.5 py-0.5 text-xs font-black tracking-wider shadow-md tabular-nums',
                  style.badge,
                )}
              >
                <Sparkles className="size-3" aria-hidden="true" />
                {String(safeIndex + 1).padStart(2, '0')}
              </span>
              <span className="max-w-48 truncate rounded-md border border-dashed border-white/40 bg-white/10 px-2 py-0.5 text-[11px] font-semibold tracking-wider text-pink-100 backdrop-blur-xs">
                {songName}
              </span>
            </div>

            {hasRomaji ? (
              <p className="text-xs font-semibold tracking-wider text-pink-100/80 sm:text-sm">
                {activeCue.romaji}
              </p>
            ) : null}

            {/* 日系高饱和糖果色块主歌词卡 */}
            {renderOriginal ? (
              <div
                className={cn(
                  'rounded-xl border-2 border-white px-5 py-3.5 shadow-[0_14px_38px_rgba(0,0,0,0.45),0_0_32px_rgba(251,113,133,0.3)] sm:px-8 sm:py-5',
                  style.bg,
                )}
              >
                <p className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1 text-2xl leading-snug font-black tracking-tight sm:text-5xl">
                  {tokens.map((token, idx) => {
                    const isCurrent = idx === activeTokenIdx
                    const isSung = idx <= activeTokenIdx
                    return (
                      <span
                        key={`${idx}-${token}`}
                        className={cn(
                          'inline-block transition-transform duration-200',
                          isCurrent && '-translate-y-1 scale-110',
                          !isSung && 'opacity-55',
                        )}
                      >
                        {token}
                      </span>
                    )
                  })}
                </p>
              </div>
            ) : null}

            {hasTranslation ? (
              <p
                className={cn(
                  'rounded-lg border border-white/25 bg-[#0b0d24]/70 px-4 py-1.5 text-balance backdrop-blur-xs',
                  renderOriginal
                    ? 'text-sm font-semibold text-pink-50 sm:text-lg'
                    : 'text-2xl font-black text-white sm:text-4xl',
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
          className="group/cue inline-flex max-w-3xl cursor-pointer items-center gap-2 text-sm font-medium text-pink-100/50 transition-colors hover:text-pink-100 sm:text-base"
        >
          <span className="truncate">{getNeighborCueText(nextCue, tracks)}</span>
          {duration && nextCue.time <= duration ? <CueTimePill time={nextCue.time} /> : null}
        </button>
      ) : null}
    </div>
  )
}
