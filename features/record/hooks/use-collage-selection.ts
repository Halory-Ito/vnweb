import { useQuery } from '@tanstack/react-query'
import { useAtomValue } from 'jotai'
import { useMemo, useState } from 'react'

import { showNsfwAtom } from '@/atom/global'
import { gameLibraryCardsQuery } from '@/lib/game-library-queries'

export function useCollageSelection() {
  const query = useQuery(gameLibraryCardsQuery(useAtomValue(showNsfwAtom)))
  const [keyword, setKeyword] = useState('')
  const [ids, setIds] = useState<string[]>([])
  const [titles, setTitles] = useState<Record<string, string>>({})
  const games = query.data ?? []
  const selected = useMemo(
    () => ids.flatMap((id) => query.data?.find((game) => game.id === id) ?? []),
    [ids, query.data],
  )
  const visibleIds = selected.map((game) => game.id)
  const matches = useMemo(() => {
    const search = keyword.trim().toLowerCase()
    return query.data?.filter((game) => game.title.toLowerCase().includes(search)) ?? []
  }, [keyword, query.data])
  function toggle(id: string) {
    if (visibleIds.includes(id)) setIds(visibleIds.filter((value) => value !== id))
    else if (visibleIds.length < 9) setIds([...visibleIds, id])
  }
  return {
    query,
    games,
    matches,
    selected,
    visibleIds,
    keyword,
    setKeyword,
    toggle,
    titles,
    rename: (id: string, value: string) => setTitles((prev) => ({ ...prev, [id]: value })),
    clear: () => {
      setIds([])
      setTitles({})
    },
  }
}
