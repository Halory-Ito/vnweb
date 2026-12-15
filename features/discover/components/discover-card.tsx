'use client'

import { CheckIcon, DownloadIcon, ImageOffIcon, StarIcon } from 'lucide-react'
import Link from 'next/link'
import { memo, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BusyLabel } from '@/components/ui/loading'
import { Skeleton } from '@/components/ui/skeleton'
import { getProxyImageUrl } from '@/lib/proxy-image'
import { DEFAULT_LAYOUT_SETTINGS } from '@/lib/settings/layout-settings'

import type { DiscoverItem } from '../types'

const CARD_RADIUS_STYLE = {
  borderRadius: `var(--game-card-radius, ${DEFAULT_LAYOUT_SETTINGS.gameCardRadius}px)`,
}

type DiscoverCardProps = {
  item: DiscoverItem
  order: number
  localGameId: number | null
  importing: boolean
  noImageMode: boolean
  onSelect: (item: DiscoverItem) => void
  onImport: (item: DiscoverItem) => void
}

export const DiscoverCard = memo(function DiscoverCard({
  item,
  order,
  localGameId,
  importing,
  noImageMode,
  onSelect,
  onImport,
}: DiscoverCardProps) {
  const [imgState, setImgState] = useState<'primary' | 'fallback' | 'failed'>('primary')
  const primarySrc = !noImageMode && item.cover ? getProxyImageUrl(item.cover) : ''
  const fallbackSrc = !noImageMode && item.fallbackCover ? getProxyImageUrl(item.fallbackCover) : ''
  const coverSrc = imgState === 'primary' ? primarySrc : imgState === 'fallback' ? fallbackSrc : ''

  const handleImgError = () => {
    if (imgState === 'primary' && fallbackSrc) {
      setImgState('fallback')
    } else {
      setImgState('failed')
    }
  }

  return (
    <article
      style={CARD_RADIUS_STYLE}
      className="dark:border-input dark:bg-input/20 group hover:border-primary/40 flex flex-col overflow-hidden border transition-colors"
    >
      {noImageMode ? null : (
        <button
          type="button"
          onClick={() => onSelect(item)}
          aria-label={`查看 ${item.title} 详情`}
          className="bg-muted/40 relative aspect-[3/4] w-full cursor-pointer overflow-hidden text-left"
        >
          {coverSrc ? (
            <img
              src={coverSrc}
              alt={item.title}
              loading="lazy"
              onError={handleImgError}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="text-muted-foreground flex h-full w-full items-center justify-center">
              <ImageOffIcon className="size-8" aria-hidden="true" />
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-1.5">
            <Badge
              variant="outline"
              className="bg-background/85 border-border/70 px-2 py-0.5 text-xs font-semibold tabular-nums backdrop-blur-xs"
            >
              #{order}
            </Badge>

            {item.rating !== null ? (
              <Badge
                variant="outline"
                className="bg-background/85 border-border/70 gap-1 px-2 py-0.5 text-xs font-semibold tabular-nums backdrop-blur-xs"
              >
                <StarIcon className="size-3 fill-current" aria-hidden="true" />
                <span>{item.rating.toFixed(1)}</span>
              </Badge>
            ) : null}
          </div>
        </button>
      )}

      <div className="flex flex-1 flex-col gap-2 p-3">
        {noImageMode ? (
          <div className="flex items-center justify-between gap-1.5">
            <Badge variant="outline" className="px-2 py-0.5 text-xs font-semibold tabular-nums">
              #{order}
            </Badge>
            {item.rating !== null ? (
              <Badge
                variant="outline"
                className="gap-1 px-2 py-0.5 text-xs font-semibold tabular-nums"
              >
                <StarIcon className="size-3 fill-current" aria-hidden="true" />
                <span>{item.rating.toFixed(1)}</span>
              </Badge>
            ) : null}
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => onSelect(item)}
          className="hover:text-primary line-clamp-2 min-h-[2.75em] cursor-pointer text-left text-sm leading-snug font-semibold"
          title={item.title}
        >
          {item.title}
        </button>

        <div className="mt-auto space-y-2 pt-1">
          <div className="text-muted-foreground flex items-center justify-between gap-2 text-xs">
            <span className="truncate">{item.developer || item.released || '-'}</span>
            {item.developer && item.released ? (
              <span className="shrink-0 tabular-nums">{item.released.slice(0, 10)}</span>
            ) : null}
          </div>

          {localGameId !== null ? (
            <Button asChild variant="outline" size="sm" className="w-full gap-1.5">
              <Link href={`/game/info/${localGameId}`}>
                <CheckIcon className="text-primary size-3.5" aria-hidden="true" />
                <span>已在库中</span>
              </Link>
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={importing}
              onClick={() => onImport(item)}
              className="w-full gap-1.5"
            >
              {importing ? null : <DownloadIcon className="size-3.5" aria-hidden="true" />}
              <BusyLabel busy={importing}>导入</BusyLabel>
            </Button>
          )}
        </div>
      </div>
    </article>
  )
})

export function DiscoverSkeletonGrid({
  count,
  noImageMode,
  className,
}: {
  count: number
  noImageMode: boolean
  className: string
}) {
  return (
    <div role="status" aria-live="polite" aria-label="正在加载外部游戏列表" className={className}>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          style={CARD_RADIUS_STYLE}
          className="dark:border-input dark:bg-input/20 overflow-hidden border"
        >
          {noImageMode ? null : <Skeleton className="aspect-[3/4] w-full rounded-none" />}
          <div className="space-y-2 p-3">
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-8 w-full" />
          </div>
        </div>
      ))}
    </div>
  )
}
