import { useMemo, useState } from 'react'

import { GAME_LIBRARY_SORT_OPTIONS, sortLibraryGames } from '../lib/library-grouping'

import type { GameCardListItem, GameLibrarySortField, GameLibrarySortOrder } from '@/types'

export function useLibraryGameSort<Game extends GameCardListItem>(
  games: Game[],
  initialField: GameLibrarySortField = 'last_run',
  initialOrder: GameLibrarySortOrder = 'desc',
) {
  const [field, setField] = useState<GameLibrarySortField>(initialField)
  const [order, setOrder] = useState<GameLibrarySortOrder>(initialOrder)

  const items = useMemo(() => sortLibraryGames(games, field, order), [field, games, order])

  const changeField = (value: string) => {
    const option = GAME_LIBRARY_SORT_OPTIONS.find(({ field: itemField }) => itemField === value)
    if (option) setField(option.field)
  }

  const toggleOrder = () => setOrder((current) => (current === 'asc' ? 'desc' : 'asc'))

  return { items, field, order, sortOptions: GAME_LIBRARY_SORT_OPTIONS, changeField, toggleOrder }
}
