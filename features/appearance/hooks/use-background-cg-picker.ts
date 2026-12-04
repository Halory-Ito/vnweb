import { useQuery } from '@tanstack/react-query'
import { useAtomValue } from 'jotai'
import { useState } from 'react'

import { getCgFoldersApi, getGameCgsApi } from '@/api/cg'
import { showNsfwAtom } from '@/atom/global'

const CG_PAGE_SIZE = 24

export function useBackgroundCgPicker(active: boolean) {
  const includeNsfw = useAtomValue(showNsfwAtom)
  const [gameId, setGameId] = useState(0)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [visibleCount, setVisibleCount] = useState(CG_PAGE_SIZE)

  const foldersQuery = useQuery({
    queryKey: ['cg-folders', includeNsfw, '', 'count_desc'],
    queryFn: () => getCgFoldersApi({ includeNsfw, sort: 'count_desc' }),
    enabled: active,
  })
  const folders = foldersQuery.data?.items ?? []
  const hasGame = folders.some((folder) => folder.gameId === gameId)
  const cgsQuery = useQuery({
    queryKey: ['game-cgs', gameId],
    queryFn: () => getGameCgsApi(gameId),
    enabled: active && hasGame,
  })
  const cgs = hasGame ? (cgsQuery.data ?? []) : []
  const selectedCg = cgs.find((cg) => cg.id === selectedId)

  function selectGame(id: number) {
    setGameId(id)
    setSelectedId(null)
    setVisibleCount(CG_PAGE_SIZE)
  }

  return {
    folders,
    foldersQuery,
    gameId: hasGame ? String(gameId) : '',
    selectGame,
    cgsQuery,
    visibleCgs: cgs.slice(0, visibleCount),
    canLoadMore: cgs.length > visibleCount,
    loadMore: () => setVisibleCount((count) => count + CG_PAGE_SIZE),
    selectedCg,
    setSelectedId,
  }
}
