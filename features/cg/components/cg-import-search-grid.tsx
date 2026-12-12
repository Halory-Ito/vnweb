'use client'

import { CircleCheckIcon, Loader2Icon } from 'lucide-react'

import { Pagination } from '@/components/custom-pagination'
import { formatSearchImageCaption } from '@/features/cg/lib/cg-format'
import { buildGameImagePreviewUrl } from '@/lib/game-image-preview'
import { cn } from '@/lib/utils'

import type { GameImagePagination } from '@/hooks/use-game-image-pagination'
import type { GameSearchImageItem } from '@/types'

type CgImportSearchGridProps = {
  images: GameSearchImageItem[]
  pagination: GameImagePagination
  isSearching: boolean
  isBusy: boolean
  selectedUrls: string[]
  onToggleImage: (image: GameSearchImageItem) => void
}

export function CgImportSearchGrid({
  images,
  pagination,
  isSearching,
  isBusy,
  selectedUrls,
  onToggleImage,
}: CgImportSearchGridProps) {
  return (
    <>
      <div
        ref={pagination.scrollRef}
        aria-busy={isSearching}
        className="bg-muted/20 max-h-72 min-h-48 flex-1 overflow-y-auto rounded-md border p-2.5"
      >
        {images.length === 0 ? (
          <div className="text-muted-foreground flex h-40 items-center justify-center gap-2 text-sm">
            {isSearching ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                <span className="sr-only">搜索中</span>
              </>
            ) : (
              <span>暂无图片，请先执行搜索</span>
            )}
          </div>
        ) : (
          <div className="enter-dialog grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((item) => {
              const isSelected = selectedUrls.includes(item.url)
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => onToggleImage(item)}
                  className={cn(
                    'bg-muted/25 hover:bg-muted/45 focus-visible:ring-ring relative flex flex-col overflow-hidden rounded-md border text-left transition-colors focus-visible:ring-2 focus-visible:outline-none',
                    isSelected && 'ring-primary bg-muted/45 ring-2',
                  )}
                >
                  <div className="bg-muted/35 aspect-video w-full overflow-hidden">
                    <img
                      src={buildGameImagePreviewUrl(item.thumb || item.url)}
                      alt={item.label || `图片 ${item.id}`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="bg-background/85 flex w-full items-center justify-between gap-2 px-2 py-1.5 text-xs">
                    <span className="truncate tabular-nums">{formatSearchImageCaption(item)}</span>
                    {isSelected ? (
                      <CircleCheckIcon className="text-primary size-4 shrink-0" />
                    ) : null}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {pagination.total > 0 ? (
        <Pagination
          page={pagination.page}
          pageSize={pagination.pageSize}
          total={pagination.total}
          totalPages={pagination.totalPages}
          disabled={isSearching || isBusy}
          pageSizeOptions={pagination.pageSizeOptions}
          itemUnit="张"
          itemName="图片"
          onPageChange={pagination.changePage}
          onPageSizeChange={pagination.changePageSize}
        />
      ) : null}
    </>
  )
}
