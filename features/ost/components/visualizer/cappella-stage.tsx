'use client'

import { Disc3, Music2, Sparkles } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'

import { CueTimePill } from './cue-time-pill'
import { resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

const AVATAR_TONES = [
  'bg-emerald-500/20 text-emerald-500 border-emerald-500/35',
  'bg-sky-500/20 text-sky-500 border-sky-500/35',
  'bg-pink-500/20 text-pink-500 border-pink-500/35',
  'bg-amber-500/20 text-amber-500 border-amber-500/35',
] as const

export function CappellaStage({
  songId,
  songName,
  album,
  cues,
  activeIndex,
  duration,
  tracks,
  onSeek,
}: VisualizerStageProps) {
  const safeIndex = activeIndex >= 0 ? activeIndex : 0
  const start = Math.max(0, safeIndex - 2)
  const end = Math.min(cues.length - 1, safeIndex + 1)
  const visible = cues.slice(start, end + 1)

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3.5 px-3 sm:gap-4">
      <AnimatePresence mode="popLayout" initial={false}>
        {visible.map((cue, idx) => {
          const realIndex = start + idx
          const isCurrent = realIndex === safeIndex
          const isRight = realIndex % 2 === 1
          const disabled = !duration || cue.time > duration
          const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(cue, tracks)
          const tone = AVATAR_TONES[realIndex % AVATAR_TONES.length]

          return (
            <motion.div
              key={`cappella-${songId}-${realIndex}-${cue.time}`}
              layout="position"
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{
                opacity: isCurrent ? 1 : realIndex < safeIndex ? 0.54 : 0.32,
                y: 0,
                scale: isCurrent ? 1 : 0.95,
              }}
              exit={{ opacity: 0, y: -20, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 220, damping: 26 }}
              className={cn('flex items-end gap-2.5', isRight ? 'flex-row-reverse' : 'flex-row')}
            >
              <div
                className={cn(
                  'flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border sm:size-10',
                  !isRight && album?.cover ? 'border-foreground/15' : tone,
                )}
              >
                {!isRight && album?.cover ? (
                  <img src={album.cover} alt={songName} className="size-full object-cover" />
                ) : isRight ? (
                  <Sparkles className="size-4" aria-hidden="true" />
                ) : (
                  <Disc3 className="size-4" aria-hidden="true" />
                )}
              </div>

              <button
                type="button"
                disabled={disabled}
                onClick={() => onSeek(cue.time)}
                className={cn(
                  'group/cue max-w-[80%] cursor-pointer rounded-2xl border px-4 py-2.5 text-left backdrop-blur-md transition-colors disabled:cursor-default sm:max-w-[74%] sm:px-5 sm:py-3',
                  isRight ? 'rounded-br-sm' : 'rounded-bl-sm',
                  isCurrent
                    ? 'bg-background/80 border-primary/45 shadow-lg'
                    : 'bg-background/45 border-border/50 hover:bg-background/65',
                )}
              >
                {hasRomaji ? (
                  <p className="text-foreground/60 mb-0.5 text-xs font-medium">{cue.romaji}</p>
                ) : null}

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      'leading-snug text-balance',
                      isCurrent
                        ? 'text-foreground text-lg font-bold sm:text-2xl'
                        : 'text-foreground/85 text-sm font-medium sm:text-lg',
                    )}
                  >
                    {renderOriginal
                      ? cue.original
                      : hasTranslation
                        ? cue.translation
                        : (cue.romaji ?? cue.original)}
                  </span>
                  {isCurrent ? (
                    <Music2
                      className="text-primary size-3.5 shrink-0 opacity-80"
                      aria-hidden="true"
                    />
                  ) : null}
                  {!disabled ? <CueTimePill time={cue.time} /> : null}
                </div>

                {hasTranslation && renderOriginal ? (
                  <p className="text-foreground/75 mt-1 text-xs font-medium sm:text-base">
                    {cue.translation}
                  </p>
                ) : null}
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
