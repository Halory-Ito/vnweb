'use client'

import { PvGridCard } from './pv-grid-card'
import { PV_GRID_CLASS, PvGridSkeleton } from '@/components/pv-grid-skeleton'
import { Button } from '@/components/ui/button'
import { EmptyArtwork } from '@/components/ui/empty-artwork'
import { enterCards } from '@/lib/content-entrance'

import type { PvCategoryFilter } from '../lib/pv-library'
import type { PvItem } from '../types'

type Props = {
  items: PvItem[]
  activeCategory: PvCategoryFilter
  hasMore: boolean
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  onSelect: (item: PvItem) => void
  bottomRef: React.Ref<HTMLDivElement>
}

export function PvManageContent({
  items,
  activeCategory,
  hasMore,
  isLoading,
  isError,
  onRetry,
  onSelect,
  bottomRef,
}: Props) {
  if (isLoading) return <PvGridSkeleton />

  if (isError && !items.length)
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10">
        <p className="text-muted-foreground text-sm">PV 加载失败</p>
        <Button variant="outline" onClick={onRetry}>
          重试
        </Button>
      </div>
    )

  if (!items.length)
    return (
      <div
        data-page-empty
        className="text-muted-foreground flex min-h-48 w-full flex-col items-center justify-center gap-3 py-6 text-center text-sm"
      >
        <EmptyArtwork />
        当前条件下没有 PV
      </div>
    )

  return (
    <section aria-label="PV 列表" className="flex min-w-0 flex-col gap-4">
      <ul ref={enterCards} className={PV_GRID_CLASS}>
        {items.map((item) => (
          <li key={item.id} className="min-w-0">
            <PvGridCard item={item} activeCategory={activeCategory} onSelect={onSelect} />
          </li>
        ))}
      </ul>
      {hasMore && (
        <div key={items.length} ref={bottomRef} aria-hidden="true" className="h-px shrink-0" />
      )}
    </section>
  )
}
