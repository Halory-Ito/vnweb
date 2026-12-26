import { memo, useMemo } from 'react'

import { GAME_GRID_CLASS } from './game-home-grid'
import { WindowedGrid } from '@/components/windowed-grid'
import { GameCard } from '@/features/game'

import type { GameCardsData, SelectableGameProps } from '../views/game-home'

function SelectableGameGrid({
  games,
  selectedGameIds,
  selectionMode,
  onToggleSelect,
  layoutScope,
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
  onEndReached,
}: SelectableGameProps & {
  games: GameCardsData
  layoutScope?: string
  hasNextPage?: boolean
  isFetchingNextPage?: boolean
  isFetchNextPageError?: boolean
  onEndReached?: () => void
}) {
  const selectedIds = useMemo(() => new Set(selectedGameIds), [selectedGameIds])

  return (
    <WindowedGrid
      items={games}
      className={GAME_GRID_CLASS}
      windowClassName="[&_h3]:min-h-10"
      estimateRowHeight={276}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      isFetchNextPageError={isFetchNextPageError}
      onEndReached={onEndReached}
    >
      {(game, index) => (
        <GameCard
          key={game.id}
          {...game}
          coverPriority={layoutScope || index >= 8 ? undefined : index < 2 ? 'high' : 'eager'}
          layoutScope={layoutScope}
          isSelected={selectedIds.has(game.id)}
          showSelection
          selectionMode={selectionMode}
          onToggleSelect={onToggleSelect}
        />
      )}
    </WindowedGrid>
  )
}

export default memo(SelectableGameGrid)
