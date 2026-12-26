'use client'

import { Gamepad2Icon } from 'lucide-react'

import { useLibraryGameSort } from '../hooks/use-library-game-sort'
import { GameCardsData, SelectableGameProps } from '../views/game-home'
import AreaHeader from './area-header'
import { GameGridSkeleton } from './game-grid-skeleton'
import LibraryFolderHeader from './library-folder-header'
import LibraryGameFilter, { type LibraryGameFilterProps } from './library-game-filter'
import LibraryGameSort, { type LibraryGameSortProps } from './library-game-sort'
import SelectableGameGrid from './selectable-game-grid'
import { Button } from '@/components/ui/button'
import { Empty, EmptyTitle } from '@/components/ui/empty'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'
import { Spinner } from '@/components/ui/spinner'
import { GameHeaderControls } from '@/features/game'
import { cn } from '@/lib/utils'

type AllGameProps = SelectableGameProps & {
  loading?: boolean
  gameCards: GameCardsData
  totalCount?: number
  title?: string
  headerVariant?: 'card' | 'plain' | 'folder'
  showSearch?: boolean
  filters: LibraryGameFilterProps & { isSearching: boolean }
  sortControls?: LibraryGameSortProps
  hasNextPage?: boolean
  isFetchingNextPage?: boolean
  isFetchNextPageError?: boolean
  onLoadMore?: () => void
  observeBottom?: (node: HTMLDivElement | null) => void
}

const AllGame = ({
  loading,
  gameCards,
  totalCount,
  title = '所有游戏',
  headerVariant = 'card',
  showSearch = true,
  filters,
  sortControls: externalSortControls,
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
  onLoadMore,
  observeBottom,
  selectedGameIds,
  selectionMode,
  onToggleSelect,
}: AllGameProps) => {
  const { items: localSortedItems, ...localSortControls } = useLibraryGameSort(
    externalSortControls ? [] : gameCards,
  )
  const items = externalSortControls ? gameCards : localSortedItems
  const sortControls = externalSortControls ?? localSortControls
  const displayCount = totalCount ?? items.length
  const controls = (
    <div className="flex shrink-0 items-center gap-2">
      {showSearch ? <GameHeaderControls collapsible /> : null}
      <LibraryGameFilter {...filters} />
      <LibraryGameSort {...sortControls} />
    </div>
  )
  return (
    <section className="min-w-0 space-y-3">
      {headerVariant === 'folder' ? (
        <LibraryFolderHeader title={title}>{controls}</LibraryFolderHeader>
      ) : (
        <div
          className={cn(
            'flex items-center justify-between gap-2',
            headerVariant === 'card' &&
              'bg-background dark:bg-input/30 dark:border-input rounded-xl p-3',
          )}
        >
          <AreaHeader
            icon={Gamepad2Icon}
            title={title}
            count={loading ? undefined : displayCount}
          />
          {controls}
        </div>
      )}
      <SkeletonTransition loading={Boolean(loading)} hasEntrance={items.length > 0}>
        {loading ? (
          <GameGridSkeleton />
        ) : items.length ? (
          <div className="space-y-3">
            <SelectableGameGrid
              games={items}
              selectedGameIds={selectedGameIds}
              selectionMode={selectionMode}
              onToggleSelect={onToggleSelect}
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
              isFetchNextPageError={isFetchNextPageError}
              onEndReached={onLoadMore}
            />
            {hasNextPage ? <div ref={observeBottom} className="h-4" /> : null}
            {isFetchingNextPage ? (
              <div role="status" className="flex justify-center py-2">
                <Spinner aria-label="正在加载更多游戏" />
              </div>
            ) : null}
            {hasNextPage &&
            onLoadMore &&
            (isFetchNextPageError || typeof IntersectionObserver === 'undefined') ? (
              <Button variant="outline" className="mx-auto flex" onClick={onLoadMore}>
                {isFetchNextPageError ? '重试加载' : '加载更多'}
              </Button>
            ) : null}
          </div>
        ) : (
          <Empty className="min-h-44">
            <EmptyTitle>
              {filters.isSearching || filters.activeCount ? '没有符合条件的游戏' : '暂无游戏'}
            </EmptyTitle>
          </Empty>
        )}
      </SkeletonTransition>
    </section>
  )
}

export default AllGame
