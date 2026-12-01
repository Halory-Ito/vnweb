'use client'

import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon } from 'lucide-react'

import { CgGallerySlide } from './cg-gallery-slide'
import { Button } from '@/components/ui/button'
import { getCgDisplayName } from '@/features/cg/lib/cg-format'
import {
  CG_GALLERY_NEIGHBOR_DISTANCE,
  CG_GALLERY_SIDE_SCALE,
} from '@/features/cg/lib/cg-gallery-layout'
import { cn } from '@/lib/utils'

import type { useCgGallery } from '@/features/cg/hooks/use-cg-gallery'
import type { CSSProperties, ReactNode } from 'react'

export const GALLERY_BUTTON =
  'rounded-full border-white/10 bg-[#242424] text-white hover:bg-[#353535] hover:text-white dark:border-white/10 dark:bg-[#242424] dark:hover:bg-[#353535]'

const STAGE_STYLE = {
  '--cg-side-scale': CG_GALLERY_SIDE_SCALE,
  '--cg-near-spacing': CG_GALLERY_NEIGHBOR_DISTANCE - 0.5,
} as CSSProperties

type CgGallerySceneProps = {
  gallery: ReturnType<typeof useCgGallery>
  actions: ReactNode
}

export function CgGalleryScene({ gallery, actions }: CgGallerySceneProps) {
  const { active, canNavigate, count, currentIndex, playing, setPlaying, step } = gallery
  return (
    <div className="relative size-full [--cg-max-width:50dvh] [--cg-width:min(70vw,var(--cg-max-width))] sm:[--cg-width:min(34vw,var(--cg-max-width))] lg:[--cg-width:min(24vw,var(--cg-max-width))] [@media(max-height:440px)]:[--cg-max-width:40dvh]">
      <div className="absolute top-3 right-3 z-10 flex gap-2 sm:top-4 sm:right-4">
        {canNavigate ? (
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            className={GALLERY_BUTTON}
            aria-label={playing ? '暂停自动播放' : '开始自动播放'}
            onClick={() => setPlaying(!playing)}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </Button>
        ) : null}
        {actions}
      </div>
      <div
        {...gallery.stageHandlers}
        style={STAGE_STYLE}
        onFocus={() => setPlaying(false)}
        onMouseEnter={() => gallery.setHovered(true)}
        onMouseLeave={() => gallery.setHovered(false)}
        className={cn(
          'group/stage absolute inset-x-0 top-[41%] h-[calc(var(--cg-width)*1.16)] -translate-y-1/2 [--cg-gap:16px] select-none sm:[--cg-gap:clamp(32px,8.5vw,96px)] lg:[--cg-gap:clamp(64px,10vw,160px)] data-dragging:cursor-grabbing data-dragging:[&_button]:cursor-grabbing',
          canNavigate && 'touch-none',
        )}
      >
        {gallery.slides.map(({ cg, offset, position, duplicate }) => (
          <CgGallerySlide
            key={`${cg.id}:${position}`}
            cg={cg}
            offset={offset}
            duplicate={duplicate}
            onSelect={(event) => gallery.selectSlide(offset, event.detail === 0)}
          />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-3 top-[calc(41%+var(--cg-width)*0.4)] flex flex-col items-center gap-[clamp(0.5rem,3dvh,2.5rem)] pt-4 text-center sm:pt-7 [@media(max-height:440px)]:gap-1 [@media(max-height:440px)]:pt-1">
        <div
          className="min-h-12 w-full max-w-xl sm:min-h-14 [@media(max-height:440px)]:min-h-0"
          aria-live={playing ? 'off' : 'polite'}
          aria-atomic="true"
        >
          <p className="truncate text-base font-semibold sm:text-xl">{getCgDisplayName(active)}</p>
          {active.description.trim() ? (
            <p className="mt-1 truncate text-sm text-neutral-200 sm:text-base">
              {active.description}
            </p>
          ) : null}
        </div>
        <div className="pointer-events-auto flex items-center gap-5 sm:gap-7">
          {canNavigate ? (
            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              className={GALLERY_BUTTON}
              aria-label="上一张 CG"
              onClick={() => step(-1)}
            >
              <ChevronLeftIcon />
            </Button>
          ) : null}
          <span className="text-sm tabular-nums">
            {String(currentIndex + 1).padStart(2, '0')}
            <span className="text-neutral-200"> / {String(count).padStart(2, '0')}</span>
          </span>
          {canNavigate ? (
            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              className={GALLERY_BUTTON}
              aria-label="下一张 CG"
              onClick={() => step(1)}
            >
              <ChevronRightIcon />
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
