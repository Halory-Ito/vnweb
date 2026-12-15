'use client'

import { CheckIcon, DownloadIcon, ExternalLinkIcon, ImageOffIcon, StarIcon } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { BusyLabel } from '@/components/ui/loading'
import { getProxyImageUrl } from '@/lib/proxy-image'
import { DEFAULT_LAYOUT_SETTINGS } from '@/lib/settings/layout-settings'

import type { DiscoverItem } from '../types'

const COVER_RADIUS_STYLE = {
  borderRadius: `var(--game-card-radius, ${DEFAULT_LAYOUT_SETTINGS.gameCardRadius}px)`,
}

type DiscoverDetailDialogProps = {
  item: DiscoverItem | null
  localGameId: number | null
  importing: boolean
  noImageMode: boolean
  onOpenChange: (open: boolean) => void
  onImport: (item: DiscoverItem) => void
}

export function DiscoverDetailDialog({
  item,
  localGameId,
  importing,
  noImageMode,
  onOpenChange,
  onImport,
}: DiscoverDetailDialogProps) {
  const [imgState, setImgState] = useState<'primary' | 'fallback' | 'failed'>('primary')

  useEffect(() => {
    setImgState('primary')
  }, [item?.id, item?.provider])

  const primarySrc = !noImageMode && item?.cover ? getProxyImageUrl(item.cover) : ''
  const fallbackSrc =
    !noImageMode && item?.fallbackCover ? getProxyImageUrl(item.fallbackCover) : ''
  const coverSrc = imgState === 'primary' ? primarySrc : imgState === 'fallback' ? fallbackSrc : ''

  const handleImgError = () => {
    if (imgState === 'primary' && fallbackSrc) {
      setImgState('fallback')
    } else {
      setImgState('failed')
    }
  }

  return (
    <Dialog open={item !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        {item ? (
          <>
            <DialogHeader>
              <DialogTitle className="pr-6 leading-snug">{item.title}</DialogTitle>
              <DialogDescription className="sr-only">
                {`${item.title} 的外部游戏库详情预览与导入操作`}
              </DialogDescription>
            </DialogHeader>

            <div
              className={
                noImageMode ? 'space-y-3' : 'grid grid-cols-1 gap-4 sm:grid-cols-[160px_1fr]'
              }
            >
              {noImageMode ? null : (
                <div
                  style={COVER_RADIUS_STYLE}
                  className="bg-muted/40 aspect-[3/4] w-40 overflow-hidden border sm:w-full"
                >
                  {coverSrc ? (
                    <img
                      src={coverSrc}
                      alt={item.title}
                      onError={handleImgError}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="text-muted-foreground flex h-full w-full items-center justify-center">
                      <ImageOffIcon className="size-8" aria-hidden="true" />
                    </div>
                  )}
                </div>
              )}

              <div className="min-w-0 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {item.rank !== null ? (
                    <Badge variant="outline" className="tabular-nums">
                      排名 #{item.rank}
                    </Badge>
                  ) : null}
                  {item.rating !== null ? (
                    <Badge variant="outline" className="gap-1 tabular-nums">
                      <StarIcon className="size-3 fill-current" aria-hidden="true" />
                      <span>
                        {item.rating.toFixed(1)}
                        {item.ratingCount ? ` (${item.ratingCount})` : ''}
                      </span>
                    </Badge>
                  ) : null}
                  {item.released ? (
                    <Badge variant="outline" className="tabular-nums">
                      {item.released}
                    </Badge>
                  ) : null}
                  {item.developer ? <Badge variant="outline">{item.developer}</Badge> : null}
                </div>

                {item.originalTitle && item.originalTitle !== item.title ? (
                  <p className="text-muted-foreground text-sm">{item.originalTitle}</p>
                ) : null}

                {item.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs font-normal">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                ) : null}

                {item.summary ? (
                  <p className="text-sm leading-relaxed whitespace-pre-line">{item.summary}</p>
                ) : null}
              </div>
            </div>

            <DialogFooter className="flex-row justify-between gap-2 sm:justify-between">
              <Button asChild variant="outline">
                <a href={item.externalUrl} target="_blank" rel="noreferrer">
                  <ExternalLinkIcon className="size-4" aria-hidden="true" />
                  <span>原站查看</span>
                </a>
              </Button>

              {localGameId !== null ? (
                <Button asChild variant="outline">
                  <Link href={`/game/info/${localGameId}`}>
                    <CheckIcon className="text-primary size-4" aria-hidden="true" />
                    <span>查看游戏详情</span>
                  </Link>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  disabled={importing}
                  onClick={() => onImport(item)}
                >
                  {importing ? null : <DownloadIcon className="size-4" aria-hidden="true" />}
                  <BusyLabel busy={importing}>导入到游戏库</BusyLabel>
                </Button>
              )}
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
