'use client'

import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { useAtomValue } from 'jotai'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { clearGameCgsApi, getCgFoldersApi } from '@/api'
import { showNsfwAtom } from '@/atom/global'
import { getCgErrorMessage } from '@/features/cg/lib/cg-format'
import { useDebounce } from '@/hooks/use-debounce'

import type { CgFoldersSort, CgGameFolder } from '@/types/cg'

const CG_FOLDERS_PAGE_SIZE = 24

export function useCgFolders() {
  const queryClient = useQueryClient()
  const showNsfw = useAtomValue(showNsfwAtom)

  const [keywordInput, setKeywordInput] = useState('')
  const debouncedKeyword = useDebounce(keywordInput.trim(), 250)
  const [sort, setSort] = useState<CgFoldersSort>('count_desc')

  const [importTargetGameId, setImportTargetGameId] = useState<number | null>(null)
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [clearTarget, setClearTarget] = useState<CgGameFolder | null>(null)
  const [isClearing, setIsClearing] = useState(false)

  const foldersQuery = useInfiniteQuery({
    queryKey: ['cg-folders', 'pages', showNsfw, debouncedKeyword, sort],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getCgFoldersApi({
        page: pageParam,
        pageSize: CG_FOLDERS_PAGE_SIZE,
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
    gamesWithCgs: 0,
    totalCgs: 0,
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
      ? getCgErrorMessage(foldersQuery.error, '加载 CG 文件夹失败')
      : '',
    refetch: () => void foldersQuery.refetch(),
    hasActiveFilter: Boolean(debouncedKeyword),
    hasNextPage,
    isFetchingNextPage: foldersQuery.isFetchingNextPage,
    isFetchNextPageError,
    loadMore,
    observeBottom,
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
