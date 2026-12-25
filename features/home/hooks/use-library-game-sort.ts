import { useMemo, useState } from 'react'

import type { GameCardListItem } from '@/types'

function sortableDate(value: string) {
  const timestamp = Date.parse(value)
  return Number.isNaN(timestamp) ? Number.MIN_SAFE_INTEGER : timestamp
}

const sortLabels = {
  name: '名称',
  public_date: '发布日期',
  last_run: '最后运行日期',
  add_date: '添加日期',
  play_time: '游玩时间',
  rating: '评分',
} as const

type SortField = keyof typeof sortLabels
type SortOrder = 'asc' | 'desc'

const sortOptions = (Object.keys(sortLabels) as SortField[]).map((field) => ({
  field,
  label: sortLabels[field],
}))

export function useLibraryGameSort<Game extends GameCardListItem>(
  games: Game[],
  initialField: SortField = 'last_run',
  initialOrder: SortOrder = 'desc',
) {
  const [field, setField] = useState(initialField)
  const [order, setOrder] = useState(initialOrder)

  const items = useMemo(() => {
    const dir = order === 'asc' ? 1 : -1
    if (field === 'name') {
      return [...games].sort((a, b) => a.title.localeCompare(b.title) * dir)
    }
    if (field === 'play_time' || field === 'rating') {
      const key = field === 'play_time' ? 'playTime' : 'rating'
      return [...games].sort((a, b) => (a[key] - b[key]) * dir)
    }
    const key =
      field === 'public_date' ? 'publishAt' : field === 'last_run' ? 'lastRunAt' : 'addedAt'
    const timestamps = new Map<Game, number>()
    for (const game of games) {
      timestamps.set(game, sortableDate(game[key]))
    }
    return [...games].sort((a, b) => ((timestamps.get(a) ?? 0) - (timestamps.get(b) ?? 0)) * dir)
  }, [field, games, order])

  const changeField = (value: string) => {
    const option = sortOptions.find(({ field }) => field === value)
    if (option) setField(option.field)
  }

  const toggleOrder = () => setOrder((current) => (current === 'asc' ? 'desc' : 'asc'))

  return { items, field, order, sortOptions, changeField, toggleOrder }
}
