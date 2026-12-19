import { FilmIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

import type { PvItem } from '../types'

export function PvCover({ item, className }: { item: PvItem; className?: string }) {
  const fallback = item.gameBg || item.gameCover
  const cover = item.metadata?.cover || fallback

  return (
    <div
      className={cn(
        'bg-muted text-muted-foreground relative grid aspect-video place-items-center overflow-hidden',
        className,
      )}
    >
      {cover ? (
        <img
          key={cover}
          referrerPolicy="no-referrer"
          onError={(event) => {
            const image = event.currentTarget
            if (fallback && image.getAttribute('src') !== fallback) image.src = fallback
            else image.hidden = true
          }}
          src={cover}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <FilmIcon aria-hidden="true" className="size-7" />
      )}
    </div>
  )
}
