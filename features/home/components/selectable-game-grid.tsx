import { memo } from 'react'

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
}: SelectableGameProps & { games: GameCardsData; layoutScope?: string }) {
  const selectedIds = new Set(selectedGameIds)

  return (
    <WindowedGrid items={games} className={GAME_GRID_CLASS} windowClassName="[&_h3]:min-h-10">
      {(game, index) => (
        <GameCard
          key={game.id}
          {...game}
          coverPriority={layoutScope || index >= 4 ? undefined : index === 0 ? 'high' : 'eager'}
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
