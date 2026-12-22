'use client'

import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useRef } from 'react'

import { useSmoothLineProgress } from '../../hooks/use-smooth-line-progress'
import { seededUnit, splitDisplayTokens } from '../../lib/visualizer-text-utils'
import { resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

type CloudFragment = {
  token: string
  x: number
  y: number
  rotate: number
  scale: number
}

export function CadenzaStage({
  songId,
  cues,
  activeIndex,
  audioTime,
  lineStart,
  lineEnd,
  isPlaying,
  tracks,
}: VisualizerStageProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const safeIndex = activeIndex >= 0 ? activeIndex : 0
  const activeCue = cues[safeIndex]

  const fragments = useMemo<CloudFragment[]>(() => {
    if (!activeCue) return []
    const tokens = splitDisplayTokens(activeCue.original).slice(0, 18)
    const count = Math.max(1, tokens.length)
    return tokens.map((token, i) => {
      const col = count <= 1 ? 0.5 : (i + 0.5) / count
      const jitterX = (seededUnit(safeIndex + 3, i * 3 + 1) - 0.5) * 14
      const jitterY = (seededUnit(safeIndex + 3, i * 3 + 2) - 0.5) * 44
      return {
        token,
        x: Math.max(8, Math.min(92, 10 + col * 80 + jitterX)),
        y: Math.max(16, Math.min(78, 48 + jitterY)),
        rotate: (seededUnit(safeIndex + 3, i * 3 + 3) - 0.5) * 16,
        scale: 0.92 + seededUnit(safeIndex + 9, i) * 0.34,
      }
    })
  }, [activeCue, safeIndex])

  const focusIdx = useSmoothLineProgress(
    stageRef,
    audioTime,
    lineStart,
    lineEnd,
    isPlaying,
    activeIndex >= 0,
    Math.max(1, fragments.length),
  )

  if (!activeCue) return null
  const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(activeCue, tracks)

  return (
    <div ref={stageRef} className="relative flex w-full max-w-5xl flex-col items-center gap-4 px-4">
      <div className="relative h-64 w-full sm:h-80">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`cadenza-${songId}-${activeCue.time}-${safeIndex}`}
            initial={{ opacity: 0, filter: 'blur(8px)', scale: 1.03 }}
            animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
            exit={{ opacity: 0, filter: 'blur(10px)', scale: 1.03 }}
            transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
            className="relative size-full"
          >
            {renderOriginal
              ? fragments.map((frag, idx) => {
                  const isFocus = idx === focusIdx
                  const isRevealed = idx <= focusIdx
                  return (
                    <motion.span
                      key={`${idx}-${frag.token}`}
                      animate={{
                        opacity: isFocus ? 1 : isRevealed ? 0.72 : 0.24,
                        scale: isFocus ? frag.scale * 1.28 : frag.scale,
                        rotate: isFocus ? 0 : frag.rotate,
                      }}
                      transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                      style={{ left: `${frag.x}%`, top: `${frag.y}%` }}
                      className={cn(
                        'pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 font-bold tracking-tight select-none',
                        isFocus
                          ? 'text-foreground text-3xl sm:text-5xl'
                          : 'text-foreground/85 text-xl sm:text-3xl',
                      )}
                    >
                      {isFocus ? (
                        <span
                          aria-hidden="true"
                          className="border-primary/65 bg-primary/10 absolute -inset-3 -z-10 rounded-full border shadow-[0_0_28px_rgba(192,132,252,0.45)]"
                        />
                      ) : null}
                      {frag.token}
                    </motion.span>
                  )
                })
              : null}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="max-w-3xl space-y-1.5 text-center">
        {hasRomaji ? (
          <p className="text-foreground/65 text-xs font-medium tracking-wide sm:text-sm">
            {activeCue.romaji}
          </p>
        ) : null}
        {hasTranslation ? (
          <p
            className={cn(
              'text-balance',
              renderOriginal
                ? 'text-foreground/80 text-base font-medium sm:text-xl'
                : 'text-foreground text-3xl font-bold sm:text-5xl',
            )}
          >
            {activeCue.translation}
          </p>
        ) : null}
      </div>
    </div>
  )
}
