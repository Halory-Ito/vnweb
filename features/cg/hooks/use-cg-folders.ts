'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAtom, useAtomValue } from 'jotai'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { clearGameCgsApi } from '@/api'
import { showNsfwAtom } from '@/atom/global'
import { getCgFoldersApi } from '@/features/cg/cg-api'
import { getCgErrorMessage } from '@/features/cg/lib/cg-format'
import { cgEditModeAtom } from '@/features/cg/lib/cg-mode-atom'
import { useDebounce } from '@/hooks/use-debounce'

import type { CgFoldersSort, CgGameFolder } from '@/types/cg'

export function useCgFolders() {
  const queryClient = useQueryClient()
  const showNsfw = useAtomValue(showNsfwAtom)
  const [isEditMode, setIsEditMode] = useAtom(cgEditModeAtom)

  const [keywordInput, setKeywordInput] = useState('')
  const debouncedKeyword = useDebounce(keywordInput.trim(), 250)
  const [sort, setSort] = useState<CgFoldersSort>('count_desc')
  const [pageSize, setPageSize] = useState(12)

  const currentFilterKey = `${showNsfw}:${debouncedKeyword}:${sort}`
  const [pageState, setPageState] = useState<{ key: string; page: number }>({
    key: currentFilterKey,
    page: 1,
  })

  const [importTargetGameId, setImportTargetGameId] = useState<number | null>(null)
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [clearTarget, setClearTarget] = useState<CgGameFolder | null>(null)
  const [isClearing, setIsClearing] = useState(false)

  const foldersQuery = useQuery({
    queryKey: ['cg-folders', showNsfw, debouncedKeyword, sort],
    queryFn: () =>
      getCgFoldersApi({
        includeNsfw: showNsfw,
        keyword: debouncedKeyword || undefined,
        sort,
      }),
  })

  const allFolders = useMemo(() => foldersQuery.data?.items ?? [], [foldersQuery.data])
  const summary = foldersQuery.data?.summary ?? {
    totalGames: 0,
    gamesWithCgs: 0,
    totalCgs: 0,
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
        queryClient.invalidateQueries({ queryKey: ['cg-folders'] }),
        queryClient.invalidateQueries({
          queryKey: gameId ? ['cg-folder', gameId] : ['cg-folder'],
        }),
        queryClient.invalidateQueries({
          queryKey: gameId ? ['game-cgs', gameId] : ['game-cgs'],
        }),
      ])
    },
    [queryClient],
  )

  const openImportDialog = useCallback((gameId?: number | null) => {
    setImportTargetGameId(gameId ?? null)
    setImportDialogOpen(true)
  }, [])

  const closeImportDialog = useCallback(() => {
    setImportDialogOpen(false)
    setImportTargetGameId(null)
  }, [])

  const confirmClearFolder = useCallback(async () => {
    if (!clearTarget) {
      return
    }
    const targetGameId = clearTarget.gameId
    setIsClearing(true)
    try {
      await clearGameCgsApi(targetGameId)
      await invalidateFolders(targetGameId)
      setClearTarget(null)
      toast.success('已清空该游戏的全部 CG')
    } catch (error) {
      toast.error(getCgErrorMessage(error, '清空 CG 失败'))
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
      ? getCgErrorMessage(foldersQuery.error, '加载 CG 文件夹失败')
      : '',
    refetch: () => void foldersQuery.refetch(),
    hasActiveFilter: Boolean(debouncedKeyword),
    importTargetGameId,
    importDialogOpen,
    openImportDialog,
    closeImportDialog,
    clearTarget,
    setClearTarget,
    isClearing,
    confirmClearFolder,
    invalidateFolders,
  }
}
