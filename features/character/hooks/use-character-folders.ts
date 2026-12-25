'use client'

import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { useAtomValue } from 'jotai'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { clearVndbCharactersByGameId } from '@/api'
import { showNsfwAtom } from '@/atom/global'
import { getCharacterFoldersApi } from '@/features/character/character-api'
import { getCharacterErrorMessage } from '@/features/character/lib/character-format'
import { useDebounce } from '@/hooks/use-debounce'

import type { CharacterFoldersSort, CharacterGameFolder } from '@/types/character'

const CHARACTER_FOLDERS_PAGE_SIZE = 24

export function useCharacterFolders() {
  const queryClient = useQueryClient()
  const showNsfw = useAtomValue(showNsfwAtom)

  const [keywordInput, setKeywordInput] = useState('')
  const debouncedKeyword = useDebounce(keywordInput.trim(), 250)
  const [sort, setSort] = useState<CharacterFoldersSort>('count_desc')

  const [syncTarget, setSyncTarget] = useState<CharacterGameFolder | null>(null)
  const [clearTarget, setClearTarget] = useState<CharacterGameFolder | null>(null)
  const [isClearing, setIsClearing] = useState(false)
  const [importDialogOpen, setImportDialogOpen] = useState(false)

  const foldersQuery = useInfiniteQuery({
    queryKey: ['character-folders', 'pages', showNsfw, debouncedKeyword, sort],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getCharacterFoldersApi({
        page: pageParam,
        pageSize: CHARACTER_FOLDERS_PAGE_SIZE,
        signal,
        includeNsfw: showNsfw,
        keyword: debouncedKeyword || undefined,
        sort,
      }),
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((sum, page) => sum + page.items.length, 0)
      const total = lastPage.total ?? loaded
      return loaded < total ? pages.length + 1 : undefined
    },
  })

  const items = useMemo(
    () => foldersQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [foldersQuery.data],
  )
  const summary = foldersQuery.data?.pages[0]?.summary ?? {
    totalGames: 0,
    gamesWithCharacters: 0,
    totalCharacters: 0,
  }
  const total = foldersQuery.data?.pages[0]?.total ?? items.length

  const { fetchNextPage, hasNextPage, isFetching, isFetchNextPageError } = foldersQuery

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetching) void fetchNextPage({ cancelRefetch: false })
  }, [fetchNextPage, hasNextPage, isFetching])

  const observeBottom = useCallback(
    (node: HTMLDivElement | null) => {
      if (
        !node ||
        isFetching ||
        isFetchNextPageError ||
        typeof IntersectionObserver === 'undefined'
      ) {
        return
      }
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && node.isConnected) {
          observer.disconnect()
          loadMore()
        }
      })
      observer.observe(node)
      return () => observer.disconnect()
    },
    [isFetchNextPageError, isFetching, loadMore],
  )

  const invalidateFolders = useCallback(
    async (gameId?: number) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['character-folders'] }),
        queryClient.invalidateQueries({ queryKey: ['character-import-candidates'] }),
        queryClient.invalidateQueries({
          queryKey: gameId ? ['character-folder', gameId] : ['character-folder'],
        }),
        queryClient.invalidateQueries({
          queryKey: gameId ? ['game-characters', gameId] : ['game-characters'],
        }),
      ])
    },
    [queryClient],
  )

  const confirmClearFolder = useCallback(async () => {
    if (!clearTarget) {
      return
    }
    const targetGameId = clearTarget.gameId
    setIsClearing(true)
    try {
      await clearVndbCharactersByGameId(targetGameId)
      await invalidateFolders(targetGameId)
      setClearTarget(null)
      toast.success('已清空该游戏的全部角色')
    } catch (error) {
      toast.error(getCharacterErrorMessage(error, '清空角色失败'))
    } finally {
      setIsClearing(false)
    }
  }, [clearTarget, invalidateFolders])

  return {
    items,
    total,
    summary,
    keywordInput,
    setKeywordInput,
    sort,
    setSort,
    isLoading: foldersQuery.isLoading,
    isRefetching: foldersQuery.isRefetching && !foldersQuery.isFetchingNextPage,
    isError: foldersQuery.isError,
    errorMessage: foldersQuery.error
      ? getCharacterErrorMessage(foldersQuery.error, '加载角色文件夹失败')
      : '',
    refetch: () => void foldersQuery.refetch(),
    hasActiveFilter: Boolean(debouncedKeyword),
    hasNextPage,
    isFetchingNextPage: foldersQuery.isFetchingNextPage,
    isFetchNextPageError,
    loadMore,
    observeBottom,
    syncTarget,
    setSyncTarget,
    clearTarget,
    setClearTarget,
    isClearing,
    confirmClearFolder,
    importDialogOpen,
    setImportDialogOpen,
    invalidateFolders,
  }
}
