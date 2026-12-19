import { Film } from 'lucide-react'

import { formatPvDuration } from '../lib/pv-library'
import { Button } from '@/components/ui/button'

import type { PvVideoResult } from '../types'

export function PvSearchResult({
  item,
  onSelect,
}: {
  item: PvVideoResult
  onSelect: (item: PvVideoResult) => void
}) {
  return (
    <article className="flex min-w-0 flex-col gap-2">
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        title={item.title}
        className="group flex min-w-0 flex-col gap-2"
      >
        <div className="bg-muted relative grid aspect-video w-full place-items-center overflow-hidden rounded-lg">
          <Film aria-hidden="true" className="text-muted-foreground size-6" />
          {item.cover && (
            <img
              src={item.cover}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 size-full object-cover"
              onError={(event) => {
                event.currentTarget.hidden = true
              }}
            />
          )}
          {!!item.duration && (
            <span className="absolute right-1.5 bottom-1.5 rounded bg-black/75 px-1.5 py-0.5 text-xs text-white tabular-nums">
              {formatPvDuration(item.duration)}
            </span>
          )}
        </div>
        <span className="line-clamp-2 text-sm leading-5 font-medium wrap-anywhere group-hover:underline">
          {item.title}
        </span>
      </a>
      <div className="mt-auto flex items-center justify-between gap-2">
        <span className="text-muted-foreground truncate text-xs" title={item.author}>
          {item.author}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`选择 ${item.title}`}
          onClick={() => onSelect(item)}
        >
          选择
        </Button>
      </div>
    </article>
  )
}
