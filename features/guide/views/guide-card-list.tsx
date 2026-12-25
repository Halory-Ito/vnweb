'use client'

import { Loader2Icon } from 'lucide-react'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { EmptyArtwork } from '@/components/ui/empty-artwork'
import { Skeleton } from '@/components/ui/skeleton'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'
import GuideCard from '@/features/guide/components/guide-card'
import GuideSelectionToolbar from '@/features/guide/components/guide-selection-toolbar'
import { getGuideListApi } from '@/features/guide/guide-api'
import {
  GUIDE_LIST_PAGE_SIZE,
  useGuideGridLayout,
} from '@/features/guide/hooks/use-guide-grid-layout'
import { useGuideList } from '@/features/guide/hooks/use-guide-list'
import { enterCards } from '@/lib/content-entrance'

import type { useGuideSelection } from '@/features/guide/hooks/use-guide-selection'

export default function GuideCardList({
  keyword,
  selection,
}: {
  keyword: string
  selection: ReturnType<typeof useGuideSelection>
}) {
  const router = useRouter()
  const { containerRef, columnCount } = useGuideGridLayout()
  const list = useGuideList(keyword, GUIDE_LIST_PAGE_SIZE)
  const {
    selectedIds,
    isDeleting,
    isExporting,
    exportSelected,
    isSelectionMode,
    toggleSelect,
    clearSelection,
    selectAll,
    deleteSelected,
  } = selection

  const selectAllMatching = async () => {
    const guides = await getGuideListApi(list.search)
    selectAll(guides.map((item) => item.id))
  }

  return (
    <div ref={containerRef} className="w-full">
      <SkeletonTransition loading={list.isLoading} hasEntrance>
        {list.isLoading ? (
          <div
            className="grid gap-3"
            role="status"
            aria-label="加载攻略中"
            style={{ gridTemplateColumns: 'repeat(' + columnCount + ', minmax(0, 1fr))' }}
          >
            {Array.from({ length: columnCount * 2 }, (_, index) => (
              <Skeleton key={index} className="aspect-3/4 rounded-lg" />
            ))}
          </div>
        ) : list.isError ? (
          <div className="flex min-h-48 w-full flex-col items-center justify-center gap-3 py-6 text-center">
            <p className="text-sm font-medium">攻略列表加载失败</p>
            <Button variant="outline" onClick={() => void list.refetch()}>
              重试
            </Button>
          </div>
        ) : list.total === 0 ? (
          <div
            data-page-empty
            className="flex min-h-48 w-full flex-col items-center justify-center gap-3 py-6 text-center"
          >
            <EmptyArtwork />
            <p className="text-muted-foreground text-sm">
              {list.search ? '没有匹配的攻略' : '暂无攻略数据'}
            </p>
            {list.search ? null : <p className="text-muted-foreground text-xs">请先导入攻略</p>}
          </div>
        ) : (
          <div className="space-y-4">
            <div
              ref={enterCards}
              className="grid gap-3"
              style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
            >
              {list.items.map((guide) => (
                <div key={guide.id}>
                  <GuideCard
                    guide={guide}
                    selectionMode={isSelectionMode}
                    isSelected={selectedIds.includes(guide.id)}
                    onToggleSelect={toggleSelect}
                    onClick={() => router.push('/guide/' + guide.gameId)}
                  />
                </div>
              ))}
            </div>

            {list.hasNextPage ? <div ref={list.observeBottom} className="h-8" /> : null}

            {list.isFetchingNextPage ? (
              <div role="status" className="flex justify-center py-2">
                <Loader2Icon className="size-4 animate-spin" />
                <span className="sr-only">正在加载更多攻略</span>
              </div>
            ) : null}

            {list.hasNextPage &&
            (list.isFetchNextPageError || typeof IntersectionObserver === 'undefined') ? (
              <Button variant="outline" className="mx-auto flex" onClick={list.loadMore}>
                {list.isFetchNextPageError ? '重试加载' : '加载更多'}
              </Button>
            ) : null}

            {isSelectionMode ? (
              <GuideSelectionToolbar
                selectedCount={selectedIds.length}
                totalCount={list.total}
                isDeleting={isDeleting}
                isExporting={isExporting}
                onExport={exportSelected}
                onSelectAll={() => void selectAllMatching()}
                onClear={clearSelection}
                onConfirmDelete={deleteSelected}
              />
            ) : null}
          </div>
        )}
      </SkeletonTransition>
    </div>
  )
}
