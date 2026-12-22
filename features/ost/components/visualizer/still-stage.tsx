'use client'

import { CueTimePill } from './cue-time-pill'
import { resolveCueTracks, type VisualizerStageProps } from './types'
import { cn } from '@/lib/utils'

export function StillStage({ cues, activeIndex, duration, tracks, onSeek }: VisualizerStageProps) {
  const safeIndex = activeIndex >= 0 ? activeIndex : 0

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-7 px-4 text-center">
      {([-1, 0, 1] as const).map((offset) => {
        const idx = safeIndex + offset
        const cue = cues[idx]
        if (!cue) {
          return <div key={`still-empty-${offset}`} className="h-14" aria-hidden="true" />
        }

        const isCurrent = offset === 0
        const disabled = !duration || cue.time > duration
        const { hasRomaji, hasTranslation, renderOriginal } = resolveCueTracks(cue, tracks)

        return (
          <button
            key={`still-${idx}-${cue.time}`}
            type="button"
            disabled={disabled}
            onClick={() => onSeek(cue.time)}
            className={cn(
              'group/cue flex w-full max-w-3xl cursor-pointer flex-col items-center gap-2 rounded-2xl px-4 py-1 text-center disabled:cursor-default',
              isCurrent ? 'opacity-100' : 'opacity-30 hover:opacity-75',
            )}
          >
            {hasRomaji && isCurrent ? (
              <span className="text-foreground/65 text-sm font-medium sm:text-base">
                {cue.romaji}
              </span>
            ) : null}

            <span
              className={cn(
                'inline-flex flex-wrap items-center justify-center gap-2 leading-tight tracking-tight text-balance',
                isCurrent
                  ? 'text-foreground text-3xl font-bold sm:text-5xl'
                  : 'text-foreground/85 text-lg font-medium sm:text-2xl',
              )}
            >
              <span>
                {renderOriginal
                  ? cue.original
                  : hasTranslation
                    ? cue.translation
                    : (cue.romaji ?? cue.original)}
              </span>
              {!disabled ? <CueTimePill time={cue.time} /> : null}
            </span>

            {hasTranslation && renderOriginal ? (
              <span
                className={cn(
                  'leading-relaxed text-balance',
                  isCurrent
                    ? 'text-foreground/75 text-base font-medium sm:text-xl'
                    : 'text-foreground/60 text-sm sm:text-base',
                )}
              >
                {cue.translation}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
