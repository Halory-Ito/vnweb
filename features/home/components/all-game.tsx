'use client'

import { Gamepad2Icon } from 'lucide-react'

import { useLibraryGameSort } from '../hooks/use-library-game-sort'
import { GameCardsData, SelectableGameProps } from '../views/game-home'
import AreaHeader from './area-header'
import { GameGridSkeleton } from './game-grid-skeleton'
import LibraryFolderHeader from './library-folder-header'
import LibraryGameFilter, { type LibraryGameFilterProps } from './library-game-filter'
import LibraryGameSort from './library-game-sort'
import SelectableGameGrid from './selectable-game-grid'
import { Empty, EmptyTitle } from '@/components/ui/empty'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'
import { GameHeaderControls } from '@/features/game'
import { cn } from '@/lib/utils'

type AllGameProps = SelectableGameProps & {
  loading?: boolean
  animateCards?: boolean
  gameCards: GameCardsData
  title?: string
  headerVariant?: 'card' | 'plain' | 'folder'
  showSearch?: boolean
  filters: LibraryGameFilterProps & { isSearching: boolean }
}

const AllGame = ({
  loading,
  animateCards,
  gameCards,
  title = '所有游戏',
  headerVariant = 'card',
  showSearch = true,
  filters,
  selectedGameIds,
  selectionMode,
  onToggleSelect,
}: AllGameProps) => {
  const { items, ...sortControls } = useLibraryGameSort(gameCards)
  const controls = (
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
      {showSearch ? <GameHeaderControls className="min-w-44 flex-1 sm:w-56 sm:flex-none" /> : null}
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
            'flex flex-wrap items-center justify-between gap-2',
            headerVariant === 'card' &&
              'bg-background dark:bg-input/30 dark:border-input rounded-xl p-3',
          )}
        >
          <AreaHeader
            icon={Gamepad2Icon}
            title={title}
            count={loading ? undefined : items.length}
          />
          {controls}
        </div>
      )}
      <SkeletonTransition loading={Boolean(loading)} hasEntrance={items.length > 0}>
        {loading ? (
          <GameGridSkeleton />
        ) : items.length ? (
          <SelectableGameGrid
            games={items}
            animateCards={animateCards}
            selectedGameIds={selectedGameIds}
            selectionMode={selectionMode}
            onToggleSelect={onToggleSelect}
          />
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
