import { useMemo, useState } from 'react'

import type { GameCardListItem } from '@/types/game'

export function useTierPicker(games: GameCardListItem[], pool: GameCardListItem[] | null) {
  const [open, setOpen] = useState(false)
  const [term, setTerm] = useState('')
  const [selected, setSelected] = useState(new Set<string>())
  const [onlySelected, setOnlySelected] = useState(false)
  function changeOpen(next: boolean) {
    if (next) {
      setTerm('')
      setOnlySelected(false)
      setSelected(new Set(pool?.map((game) => game.id)))
    }
    setOpen(next)
  }
  const results = useMemo(() => {
    const query = term.trim().toLowerCase()
    return games.filter(
      (game) =>
        (!onlySelected || selected.has(game.id)) &&
        (!query ||
          game.title.toLowerCase().includes(query) ||
          game.originalTitle?.toLowerCase().includes(query)),
    )
  }, [games, term, selected, onlySelected])
  function toggle(id: string) {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }
  return {
    open,
    changeOpen,
    term,
    setTerm,
    selected,
    onlySelected,
    setOnlySelected,
    results,
    toggle,
    selectResults: () => setSelected(new Set([...selected, ...results.map((game) => game.id)])),
    clear: () => {
      setSelected(new Set())
      setOnlySelected(false)
    },
  }
}
