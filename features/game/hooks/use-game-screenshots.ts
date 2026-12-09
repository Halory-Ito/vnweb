'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

import { getGameScreenshots, updateGameScreenshotSettings } from '../game-screenshots-api'
import { selectDirectory } from '@/api'
import { isDesktopRuntime, pickDesktopGamePath } from '@/lib/desktop-window'

import type {
  ScreenshotMatchMode,
  UpdateGameScreenshotSettingsPayload,
} from '@/types/game-screenshot'

export type ScreenshotSortMode = 'newest' | 'name'

const SCREENSHOT_PAGE_SIZE = 24

function extractErrorMessage(error: unknown, fallback: string): string {
  const err = error as {
    response?: { data?: { error?: string }; status?: number }
    message?: string
  }
  return err?.response?.data?.error || err?.message || fallback
}

async function pickScreenshotDirectory(): Promise<string | null> {
  if (isDesktopRuntime()) {
    return pickDesktopGamePath('saveDirectory')
  }
  try {
    const directory = await selectDirectory('选择截图根目录')
    return directory || null
  } catch (error) {
    const status = (error as { response?: { status?: number } })?.response?.status
    if (status === 400) {
      return null
    }
    throw error
  }
}

export function useGameScreenshots(gameId: number) {
  const queryClient = useQueryClient()
  const [sortMode, setSortMode] = useState<ScreenshotSortMode>('newest')
  const [visibleCount, setVisibleCount] = useState(SCREENSHOT_PAGE_SIZE)
  const [keywordDraft, setKeywordDraft] = useState('')
  const [isPickingDirectory, setIsPickingDirectory] = useState(false)
  const [viewingId, setViewingId] = useState<string | null>(null)
  const [failedIds, setFailedIds] = useState<string[]>([])
  const viewerTriggerRef = useRef<HTMLButtonElement | null>(null)

  const query = useQuery({
    queryKey: ['game-screenshots', gameId],
    queryFn: ({ signal }) => getGameScreenshots(gameId, signal),
    enabled: Boolean(gameId),
  })

  const data = query.data
  const serverKeyword = data?.customKeyword ?? ''

  useEffect(() => {
    setKeywordDraft(serverKeyword)
  }, [serverKeyword, gameId])

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateGameScreenshotSettingsPayload) =>
      updateGameScreenshotSettings(gameId, payload),
    onSuccess: (updated, variables) => {
      queryClient.setQueryData(['game-screenshots', gameId], updated)
      if (variables.rootDirectory !== undefined || variables.matchMode !== undefined) {
        void queryClient.invalidateQueries({
          queryKey: ['game-screenshots'],
          exact: false,
          refetchType: 'none',
        })
      }
      setVisibleCount(SCREENSHOT_PAGE_SIZE)
      setFailedIds([])
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error, '更新截图配置失败'))
    },
  })

  const sortedItems = useMemo(() => {
    const items = data?.items ?? []
    if (sortMode === 'newest') return items
    return [...items].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }),
    )
  }, [data?.items, sortMode])

  const visibleItems = useMemo(
    () => sortedItems.slice(0, visibleCount),
    [sortedItems, visibleCount],
  )
  const hasMore = visibleCount < sortedItems.length

  const viewingIndex = useMemo(() => {
    if (!viewingId) return -1
    return sortedItems.findIndex((item) => item.id === viewingId)
  }, [sortedItems, viewingId])

  const viewingItem = viewingIndex >= 0 ? sortedItems[viewingIndex] : null

  const handlePickRootDirectory = useCallback(async () => {
    setIsPickingDirectory(true)
    try {
      const directory = await pickScreenshotDirectory()
      if (!directory) return
      await updateMutation.mutateAsync({ rootDirectory: directory })
    } catch (error) {
      toast.error(extractErrorMessage(error, '选择截图根目录失败'))
    } finally {
      setIsPickingDirectory(false)
    }
  }, [updateMutation])

  const handleMatchModeChange = useCallback(
    (nextMode: ScreenshotMatchMode) => {
      if (!nextMode || nextMode === data?.matchMode) return
      updateMutation.mutate({ matchMode: nextMode })
    },
    [data?.matchMode, updateMutation],
  )

  const handleApplyKeyword = useCallback(() => {
    const trimmed = keywordDraft.trim()
    if (trimmed === serverKeyword) return
    updateMutation.mutate({ customKeyword: trimmed })
  }, [keywordDraft, serverKeyword, updateMutation])

  const handleClearKeyword = useCallback(() => {
    setKeywordDraft('')
    if (!serverKeyword) return
    updateMutation.mutate({ customKeyword: '' })
  }, [serverKeyword, updateMutation])

  const handleToggleSort = useCallback(() => {
    setSortMode((prev) => (prev === 'newest' ? 'name' : 'newest'))
  }, [])

  const handleRefresh = useCallback(() => {
    setFailedIds([])
    return query.refetch()
  }, [query])

  const handleLoadMore = useCallback(() => {
    setVisibleCount((prev) => prev + SCREENSHOT_PAGE_SIZE)
  }, [])

  const openViewer = useCallback((id: string, trigger: HTMLButtonElement) => {
    viewerTriggerRef.current = trigger
    setViewingId(id)
  }, [])

  const closeViewer = useCallback(() => {
    setViewingId(null)
  }, [])

  const stepViewer = useCallback(
    (direction: -1 | 1) => {
      if (sortedItems.length <= 1 || viewingIndex < 0) return
      const nextIndex = (viewingIndex + direction + sortedItems.length) % sortedItems.length
      setViewingId(sortedItems[nextIndex].id)
    },
    [sortedItems, viewingIndex],
  )

  useEffect(() => {
    if (!viewingItem || sortedItems.length <= 1) return
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      stepViewer(event.key === 'ArrowLeft' ? -1 : 1)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [sortedItems.length, stepViewer, viewingItem])

  const markImageFailed = useCallback((id: string) => {
    setFailedIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }, [])

  const restoreViewerFocus = useCallback(() => {
    viewerTriggerRef.current?.focus()
  }, [])

  return {
    data,
    isLoading: query.isLoading,
    isError: query.isError,
    isFetching: query.isFetching,
    isBusy: isPickingDirectory || updateMutation.isPending,
    isPickingDirectory,
    sortMode,
    keywordDraft,
    setKeywordDraft,
    hasKeywordChanged: keywordDraft.trim() !== serverKeyword,
    visibleItems,
    totalCount: sortedItems.length,
    hasMore,
    failedIds,
    viewingItem,
    viewingIndex,
    handlePickRootDirectory,
    handleMatchModeChange,
    handleApplyKeyword,
    handleClearKeyword,
    handleToggleSort,
    handleRefresh,
    handleLoadMore,
    openViewer,
    closeViewer,
    stepViewer,
    markImageFailed,
    restoreViewerFocus,
  }
}
