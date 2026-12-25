'use client'

import { useCallback, useState } from 'react'

import { DiscoverCard, DiscoverSkeletonGrid } from '../components/discover-card'
import { DiscoverDetailDialog } from '../components/discover-detail-dialog'
import { DiscoverImportDialog } from '../components/discover-import-dialog'
import { DiscoverPlatformEmpty } from '../components/discover-platform-empty'
import { DiscoverToolbar } from '../components/discover-toolbar'
import { useDiscoverGames } from '../hooks/use-discover-games'
import { useDiscoverImport } from '../hooks/use-discover-import'
import { DEFAULT_DISCOVER_PAGE_SIZE } from '../lib/discover-config'
import { Button } from '@/components/ui/button'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'
import { ManualImportEditor } from '@/features/game/components/import/manual-import-editor'
import { enterCards } from '@/lib/content-entrance'

import type { DiscoverItem } from '../types'

const IMAGE_GRID_CLASS = 'grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6'
const TEXT_GRID_CLASS = 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'

export function DiscoverView() {
  const discover = useDiscoverGames()
  const importer = useDiscoverImport()
  const [previewItem, setPreviewItem] = useState<DiscoverItem | null>(null)
  const [importTarget, setImportTarget] = useState<DiscoverItem | null>(null)
  const handleRequestImport = useCallback((item: DiscoverItem) => {
    setImportTarget(item)
  }, [])

  const handleBindExisting = useCallback(
    async (item: DiscoverItem, localGameId: number, localGameTitle: string) => {
      const ok = await importer.bindGame(item, localGameId, localGameTitle)
      if (ok) {
        setImportTarget(null)
      }
    },
    [importer],
  )

  const loading = discover.isPlatformsLoading || discover.isSettingsLoading || discover.isLoading
  const hasResults = !loading && !discover.isError && discover.items.length > 0
  const gridClass = discover.noImageMode ? TEXT_GRID_CLASS : IMAGE_GRID_CLASS

  if (!discover.isPlatformsLoading && discover.provider === null) {
    return (
      <DiscoverPlatformEmpty
        failed={discover.hasPlatformLoadError}
        onRetry={discover.retryPlatformLoad}
      />
    )
  }

  return (
    <div
      ref={discover.containerRef}
      className="max-h-[100cqh] w-full space-y-4 overflow-x-hidden overflow-y-auto p-4 pt-3 sm:p-5 sm:pt-4"
    >
      {discover.isPlatformsLoading || !discover.provider ? (
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-9 w-32 sm:w-36" />
          <div className="flex items-center gap-2">
            <Skeleton className="size-9" />
            <Skeleton className="size-9" />
            <Skeleton className="size-9" />
          </div>
        </div>
      ) : (
        <DiscoverToolbar
          providers={discover.enabledProviders}
          provider={discover.provider}
          sort={discover.sort}
          sortOptions={discover.sortOptions}
          filters={discover.filters}
          activeFilterCount={discover.activeFilterCount}
          searchInput={discover.searchInput}
          noImageMode={discover.noImageMode}
          isSettingsLoading={discover.isSettingsLoading}
          onProviderChange={discover.handleProviderChange}
          onApplyQuery={discover.handleApplyQuery}
          onSearchInputChange={discover.setSearchInput}
          onClearSearch={discover.handleClearSearch}
          onNoImageModeChange={discover.handleNoImageModeChange}
        />
      )}
      <SkeletonTransition loading={loading} hasEntrance={hasResults}>
        {loading ? (
          <DiscoverSkeletonGrid
            count={DEFAULT_DISCOVER_PAGE_SIZE}
            noImageMode={discover.noImageMode}
            className={gridClass}
          />
        ) : discover.isError ? (
          <div
            role="alert"
            className="dark:border-input dark:bg-input/20 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-5"
          >
            <p className="text-destructive text-sm">{discover.errorMessage}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void discover.refetch()}
            >
              重试
            </Button>
          </div>
        ) : discover.items.length === 0 && !discover.hasNextPage ? (
          <Empty className="dark:border-input dark:bg-input/20 rounded-xl border py-12">
            <EmptyHeader>
              <EmptyTitle>没有找到匹配的游戏</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <div ref={enterCards} className={gridClass}>
            {discover.items.map((item, index) => (
              <DiscoverCard
                key={`${item.provider}:${item.id}`}
                item={item}
                order={index + 1}
                localGameId={importer.getLocalGameId(item)}
                importing={importer.isImporting(item)}
                noImageMode={discover.noImageMode}
                onSelect={setPreviewItem}
                onImport={handleRequestImport}
              />
            ))}
          </div>
        )}
      </SkeletonTransition>
      {!loading && discover.hasNextPage && (
        <div
          key={discover.lastPage}
          ref={discover.observeBottom}
          className="flex min-h-1 justify-center"
          aria-live="polite"
        >
          {discover.isFetchNextPageError ? (
            <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
              {discover.errorMessage}
              <Button variant="outline" size="sm" onClick={discover.loadMore}>
                重试
              </Button>
            </div>
          ) : discover.isFetchingNextPage ? (
            <div role="status" className="w-full" aria-label="正在加载更多游戏">
              <Skeleton className="h-9 w-full" />
            </div>
          ) : discover.manualLoad ? (
            <Button variant="outline" onClick={discover.loadMore}>
              加载更多
            </Button>
          ) : null}
        </div>
      )}

      <DiscoverDetailDialog
        item={previewItem}
        localGameId={previewItem ? importer.getLocalGameId(previewItem) : null}
        importing={previewItem ? importer.isImporting(previewItem) : false}
        noImageMode={discover.noImageMode}
        onOpenChange={(open) => {
          if (!open) setPreviewItem(null)
        }}
        onImport={handleRequestImport}
      />

      <ManualImportEditor {...importer.editor} />
      <DiscoverImportDialog
        item={importTarget}
        busy={importer.isPreparing || (importTarget !== null && importer.isImporting(importTarget))}
        onOpenChange={(open) => {
          if (
            !open &&
            !importer.isPreparing &&
            !(importTarget && importer.isImporting(importTarget))
          )
            setImportTarget(null)
        }}
        onImportNew={(item) =>
          importer.prepareImport(item, { onSuccess: () => setImportTarget(null) })
        }
        onBindExisting={handleBindExisting}
      />
    </div>
  )
}
