'use client'

import { useQuery } from '@tanstack/react-query'
import { useAtomValue } from 'jotai'

import { getGameSidebarData } from '@/api'
import { gameSearchAtom, showNsfwAtom } from '@/atom/global'
import { useDebounce } from '@/hooks/use-debounce'
import { gameLibraryGroupAtom } from '@/lib/settings/game-library-group'

export function useGameSidebar() {
  const input = useAtomValue(gameSearchAtom).trim()
  const debounced = useDebounce(input, 250)
  const search = input ? debounced : ''
  const showNsfw = useAtomValue(showNsfwAtom)
  const group = useAtomValue(gameLibraryGroupAtom)

  return useQuery({
    queryKey: ['game-sidebar', search, showNsfw, group],
    queryFn: ({ signal }) => getGameSidebarData({ signal, search, includeNsfw: showNsfw, group }),
    staleTime: Infinity,
  })
}
