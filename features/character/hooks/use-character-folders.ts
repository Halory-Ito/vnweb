'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAtom, useAtomValue } from 'jotai'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { clearVndbCharactersByGameId } from '@/api'
import { showNsfwAtom } from '@/atom/global'
import { getCharacterFoldersApi } from '@/features/character/character-api'
import { getCharacterErrorMessage } from '@/features/character/lib/character-format'
import { characterEditModeAtom } from '@/features/character/lib/character-mode-atom'
import { useDebounce } from '@/hooks/use-debounce'

import type { CharacterFoldersSort, CharacterGameFolder } from '@/types/character'

export function useCharacterFolders() {
  const queryClient = useQueryClient()
  const showNsfw = useAtomValue(showNsfwAtom)
  const [isEditMode, setIsEditMode] = useAtom(characterEditModeAtom)

  const [keywordInput, setKeywordInput] = useState('')
  const debouncedKeyword = useDebounce(keywordInput.trim(), 250)
  const [sort, setSort] = useState<CharacterFoldersSort>('count_desc')
  const [pageSize, setPageSize] = useState(12)

  const currentFilterKey = `${showNsfw}:${debouncedKeyword}:${sort}`
  const [pageState, setPageState] = useState<{ key: string; page: number }>({
    key: currentFilterKey,
    page: 1,
  })

  const [syncTarget, setSyncTarget] = useState<CharacterGameFolder | null>(null)
  const [clearTarget, setClearTarget] = useState<CharacterGameFolder | null>(null)
  const [isClearing, setIsClearing] = useState(false)
  const [importDialogOpen, setImportDialogOpen] = useState(false)

  const foldersQuery = useQuery({
    queryKey: ['character-folders', showNsfw, debouncedKeyword, sort],
    queryFn: () =>
      getCharacterFoldersApi({
        includeNsfw: showNsfw,
        keyword: debouncedKeyword || undefined,
        sort,
      }),
  })

  const allFolders = useMemo(() => foldersQuery.data?.items ?? [], [foldersQuery.data])
  const summary = foldersQuery.data?.summary ?? {
    totalGames: 0,
    gamesWithCharacters: 0,
    totalCharacters: 0,
  }

  const total = allFolders.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const rawPage = pageState.key === currentFilterKey ? pageState.page : 1
  const currentPage = Math.min(rawPage, totalPages)

  const pagedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return allFolders.slice(start, start + pageSize)
  }, [allFolders, currentPage, pageSize])

  const setPage = useCallback(
    (nextPage: number) => {
      setPageState({
        key: currentFilterKey,
        page: Math.max(1, Math.min(nextPage, totalPages)),
      })
    },
    [currentFilterKey, totalPages],
  )

  const handlePageSizeChange = useCallback(
    (nextSize: number) => {
      setPageSize(nextSize)
      setPageState({ key: currentFilterKey, page: 1 })
    },
    [currentFilterKey],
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
    isEditMode,
    setIsEditMode,
    items: pagedItems,
    total,
    summary,
    page: currentPage,
    pageSize,
    totalPages,
    keywordInput,
    setKeywordInput,
    sort,
    setSort,
    setPage,
    setPageSize: handlePageSizeChange,
    isLoading: foldersQuery.isLoading,
    isRefetching: foldersQuery.isRefetching,
    isError: foldersQuery.isError,
    errorMessage: foldersQuery.error
      ? getCharacterErrorMessage(foldersQuery.error, '加载角色文件夹失败')
      : '',
    refetch: () => void foldersQuery.refetch(),
    hasActiveFilter: Boolean(debouncedKeyword),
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
