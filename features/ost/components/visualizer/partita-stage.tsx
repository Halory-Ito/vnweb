'use client'

import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useRef } from 'react'

import { useSmoothLineProgress } from '../../hooks/use-smooth-line-progress'
import { splitDisplayTokens } from '../../lib/visualizer-text-utils'
import { CueTimePill } from './cue-time-pill'
import { getNeighborCueText, resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

const STEP_INDENTS = ['sm:ml-0', 'sm:ml-14', 'sm:ml-28', 'sm:ml-40'] as const

function buildPartitaChunks(text: string): string[] {
  const trimmed = text.trim()
  if (!trimmed) return []
  const punct = trimmed
    .split(/(?<=[，。！？、,.!?；;])\s*|\s{2,}/)
    .map((s) => s.trim())
    .filter(Boolean)
  if (punct.length >= 2 && punct.length <= 4) return punct

  const tokens = splitDisplayTokens(trimmed)
  if (tokens.length <= 4) return [trimmed]
  const chunkCount = tokens.length >= 14 ? 4 : tokens.length >= 8 ? 3 : 2
  const size = Math.ceil(tokens.length / chunkCount)
  const isCjk = /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(trimmed)
  const chunks: string[] = []
  for (let i = 0; i < chunkCount; i++) {
    const part = tokens.slice(i * size, (i + 1) * size).join(isCjk ? '' : ' ')
    if (part) chunks.push(part)
  }
  return chunks
}

export function PartitaStage({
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
  const nextCue = cues[safeIndex + 1]
  const chunks = useMemo(
    () => (activeCue ? buildPartitaChunks(activeCue.original) : []),
    [activeCue],
  )

  const activeChunkIdx = useSmoothLineProgress(
    stageRef,
    audioTime,
    lineStart,
    lineEnd,
    isPlaying,
    activeIndex >= 0,
    Math.max(1, chunks.length),
  )

  if (!activeCue) return null
  const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(activeCue, tracks)

  return (
    <div ref={stageRef} className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 px-4">
      <div className="relative flex min-h-56 w-full flex-col justify-center sm:min-h-64">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`partita-${songId}-${activeCue.time}-${safeIndex}`}
            initial={{ opacity: 0, filter: 'blur(6px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -22, filter: 'blur(8px)' }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="flex w-full flex-col gap-5"
          >
            {hasRomaji ? (
              <p className="text-foreground/60 text-xs font-medium tracking-wider sm:text-sm">
                {activeCue.romaji}
              </p>
            ) : null}

            {/* Folia 云阶：逐块阶梯下落 + 左右交替 L 形发光引导线 */}
            {renderOriginal
              ? chunks.map((chunk, idx) => {
                  const status =
                    idx < activeChunkIdx ? 'passed' : idx === activeChunkIdx ? 'active' : 'waiting'
                  const guideRight = idx % 2 === 1
                  return (
                    <motion.div
                      key={`${idx}-${chunk}`}
                      initial={{ opacity: 0, x: guideRight ? 36 : -36, scale: 0.9 }}
                      animate={{
                        opacity: status === 'waiting' ? 0.22 : status === 'active' ? 1 : 0.72,
                        x: 0,
                        scale: status === 'active' ? 1.03 : 1,
                      }}
                      transition={{ type: 'spring', stiffness: 200, damping: 22 }}
                      className={cn(
                        'relative inline-flex w-fit max-w-full items-center px-3 py-1.5',
                        STEP_INDENTS[Math.min(STEP_INDENTS.length - 1, idx)],
                      )}
                    >
                      {/* L 形竖直引导线 */}
                      <motion.span
                        aria-hidden="true"
                        animate={{ scaleY: status === 'waiting' ? 0.2 : 1 }}
                        transition={{ duration: 0.35, ease: 'easeOut' }}
                        className={cn(
                          'pointer-events-none absolute -bottom-3 h-7 w-px origin-bottom',
                          guideRight ? '-right-2' : '-left-2',
                          status === 'active'
                            ? 'bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.7)]'
                            : 'bg-foreground/22',
                        )}
                      />
                      {/* L 形水平引导线 */}
                      <motion.span
                        aria-hidden="true"
                        animate={{ scaleX: status === 'waiting' ? 0.15 : 1 }}
                        transition={{ duration: 0.35, ease: 'easeOut' }}
                        className={cn(
                          'pointer-events-none absolute -bottom-1.5 h-px w-[calc(100%+24px)]',
                          guideRight ? '-right-3 origin-right' : '-left-3 origin-left',
                          status === 'active'
                            ? 'bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.65)]'
                            : 'bg-foreground/22',
                        )}
                      />

                      <span
                        className={cn(
                          'leading-tight font-bold tracking-tight text-balance transition-all duration-300',
                          status === 'active'
                            ? 'text-foreground text-2xl drop-shadow-[0_0_20px_rgba(56,189,248,0.4)] sm:text-4xl'
                            : 'text-foreground/80 text-xl sm:text-3xl',
                        )}
                      >
                        {chunk}
                      </span>
                    </motion.div>
                  )
                })
              : null}

            {hasTranslation ? (
              <p
                className={cn(
                  'mt-1 leading-relaxed text-balance',
                  renderOriginal
                    ? 'text-foreground/75 text-base font-medium sm:text-xl'
                    : 'text-foreground text-3xl font-bold sm:text-5xl',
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
          className="group/cue text-foreground/42 hover:text-foreground/85 inline-flex max-w-3xl cursor-pointer items-center gap-2 text-sm font-medium transition-colors sm:text-base"
        >
          <span className="truncate">{getNeighborCueText(nextCue, tracks)}</span>
          {duration && nextCue.time <= duration ? <CueTimePill time={nextCue.time} /> : null}
        </button>
      ) : null}
    </div>
  )
}
