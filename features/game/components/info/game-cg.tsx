'use client'
import { useQuery } from '@tanstack/react-query'
import { ImageIcon } from 'lucide-react'
import Link from 'next/link'
import { useRef, useState } from 'react'

import { getGameCgsApi } from '@/api'
import { Button } from '@/components/ui/button'
import { EmptyArtwork } from '@/components/ui/empty-artwork'
import { Skeleton } from '@/components/ui/skeleton'
import { WindowedGrid } from '@/components/windowed-grid'
import { CgGalleryDialog } from '@/features/cg'
import { useApplyCgToGame } from '@/features/cg'
import { getCgDisplayName } from '@/features/cg'
import { buildGameImagePreviewUrl } from '@/lib/game-image-preview'

const CG_GRID_CLASS = 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'

export default function GameCg({ gameId }: { gameId: number }) {
  const [viewingId, setViewingId] = useState<number | null>(null)
  const galleryTriggerRef = useRef<HTMLButtonElement>(null)
  const [failedIds, setFailedIds] = useState<number[]>([])
  const { isApplyingMedia, handleApplyToGame } = useApplyCgToGame(gameId)

  const {
    data: items = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['game-cgs', gameId],
    queryFn: () => getGameCgsApi(gameId),
    enabled: Boolean(gameId),
  })

  if (isLoading) {
    return (
      <div className={CG_GRID_CLASS} aria-label="正在加载 CG 列表">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="aspect-video w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (isError && !items.length) {
    return (
      <div className="space-y-3 py-8 text-center">
        <p role="alert" className="text-sm font-medium">
          CG 加载失败
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
          重试
        </Button>
      </div>
    )
  }

  if (!items.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
        <EmptyArtwork />
        <p className="text-muted-foreground text-sm">暂无 CG</p>
        <Button asChild variant="outline" size="sm" className="rounded-full">
          <Link href={`/cg/${gameId}`}>前往 CG 管理</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="relative">
      <WindowedGrid items={items} className={CG_GRID_CLASS}>
        {(item) => {
          const name = getCgDisplayName(item)
          const src = buildGameImagePreviewUrl((item.thumbnail || item.url).trim())
          const hasImage = Boolean(src) && !failedIds.includes(item.id)
          return (
            <button
              key={item.id}
              type="button"
              aria-haspopup="dialog"
              onClick={(event) => {
                galleryTriggerRef.current = event.currentTarget
                setViewingId(item.id)
              }}
              className="group hover:border-primary/60 relative aspect-video w-full overflow-hidden rounded-xl border text-left transition-colors"
            >
              {hasImage ? (
                <img
                  src={src}
                  alt={name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
                  onError={() =>
                    setFailedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]))
                  }
                />
              ) : (
                <div className="text-muted-foreground flex h-full items-center justify-center">
                  <ImageIcon className="size-8 opacity-45" />
                </div>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 via-black/35 to-transparent p-2.5">
                <div className="truncate text-sm font-medium text-white">{name}</div>
              </div>
            </button>
          )
        }}
      </WindowedGrid>
      {viewingId !== null ? (
        <CgGalleryDialog
          items={items}
          initialId={viewingId}
          isApplyingMedia={isApplyingMedia}
          onClose={() => setViewingId(null)}
          restoreFocus={() => galleryTriggerRef.current?.focus()}
          onSetAsBackground={(cg) => void handleApplyToGame(cg, 'bg')}
          onSetAsCover={(cg) => void handleApplyToGame(cg, 'cover')}
        />
      ) : null}
    </div>
  )
}
