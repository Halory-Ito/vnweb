'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAtom, useSetAtom } from 'jotai'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { clearGameCgsApi, localizeGameCgsApi, updateGameSettingsById } from '@/api'
import { bgAtom } from '@/atom/global'
import { deleteCgApi, getCgFolderDetailApi } from '@/features/cg/cg-api'
import {
  getCgCategoryLabel,
  getCgDisplayName,
  getCgErrorMessage,
} from '@/features/cg/lib/cg-format'
import { cgEditModeAtom } from '@/features/cg/lib/cg-mode-atom'
import { useDebounce } from '@/hooks/use-debounce'
import { updateLastGameBackground } from '@/lib/settings/background-settings'

import type { CgDetailSort, CgRecord } from '@/types/cg'

export function useApplyCgToGame(gameId: number) {
  const queryClient = useQueryClient()
  const setBg = useSetAtom(bgAtom)
  const [isApplyingMedia, setIsApplyingMedia] = useState(false)
  const validGameId = Number.isInteger(gameId) && gameId > 0

  const handleApplyToGame = useCallback(
    async (cg: CgRecord, field: 'bg' | 'cover') => {
      if (!validGameId || isApplyingMedia) {
        return
      }
      setIsApplyingMedia(true)
      try {
        await updateGameSettingsById(gameId, { [field]: cg.url })
        if (field === 'bg') {
          setBg(cg.url)
          updateLastGameBackground(cg.url)
        }
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['game', String(gameId)] }),
          queryClient.invalidateQueries({ queryKey: ['cg-folder', gameId] }),
          queryClient.invalidateQueries({ queryKey: ['cg-folders'] }),
          queryClient.invalidateQueries({ queryKey: ['game-list'] }),
          ...(field === 'cover'
            ? [
                queryClient.invalidateQueries({ queryKey: ['game-cards'] }),
                queryClient.invalidateQueries({ queryKey: ['collections'] }),
              ]
            : []),
        ])
        toast.success(field === 'bg' ? '已设为游戏背景' : '已设为游戏封面')
      } catch (error) {
        toast.error(getCgErrorMessage(error, '设置游戏图片失败'))
      } finally {
        setIsApplyingMedia(false)
      }
    },
    [gameId, isApplyingMedia, queryClient, setBg, validGameId],
  )

  return { isApplyingMedia, handleApplyToGame }
}

export function useCgFolderDetail(gameId: number) {
  const queryClient = useQueryClient()
  const [isEditMode, setIsEditMode] = useAtom(cgEditModeAtom)
  const validGameId = Number.isInteger(gameId) && gameId > 0
  const { isApplyingMedia, handleApplyToGame } = useApplyCgToGame(gameId)

  const [keywordInput, setKeywordInput] = useState('')
  const debouncedKeyword = useDebounce(keywordInput.trim().toLowerCase(), 200)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sort, setSort] = useState<CgDetailSort>('sort_asc')

  const [viewingCgId, setViewingCgId] = useState<number | null>(null)
  const [editingCg, setEditingCg] = useState<CgRecord | null>(null)
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<CgRecord | null>(null)
  const [clearDialogOpen, setClearDialogOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isClearing, setIsClearing] = useState(false)
  const [isLocalizing, setIsLocalizing] = useState(false)

  const folderQuery = useQuery({
    queryKey: ['cg-folder', gameId],
    queryFn: () => getCgFolderDetailApi(gameId),
    enabled: validGameId,
  })

  const game = folderQuery.data?.game ?? null
  const cgs = useMemo(() => folderQuery.data?.cgs ?? [], [folderQuery.data?.cgs])

  const filteredCgs = useMemo(() => {
    const filtered = cgs.filter((item) => {
      const normalizedCategory = item.category.trim().toLowerCase()
      if (categoryFilter === 'uncategorized') {
        if (normalizedCategory) {
          return false
        }
      } else if (categoryFilter !== 'all' && normalizedCategory !== categoryFilter) {
        return false
      }

      if (!debouncedKeyword) {
        return true
      }

      const categoryLabel = getCgCategoryLabel(item.category).toLowerCase()
      return (
        item.name.toLowerCase().includes(debouncedKeyword) ||
        item.description.toLowerCase().includes(debouncedKeyword) ||
        item.source.toLowerCase().includes(debouncedKeyword) ||
        normalizedCategory.includes(debouncedKeyword) ||
        categoryLabel.includes(debouncedKeyword)
      )
    })

    const sorted = [...filtered]
    sorted.sort((a, b) => {
      if (sort === 'recent_desc') {
        const timeA = a.updatedAt || a.createdAt || ''
        const timeB = b.updatedAt || b.createdAt || ''
        return timeB.localeCompare(timeA) || b.id - a.id
      }
      if (sort === 'name_asc') {
        return (
          getCgDisplayName(a).localeCompare(getCgDisplayName(b), 'zh-CN', { numeric: true }) ||
          a.id - b.id
        )
      }
      if (sort === 'resolution_desc') {
        const areaA = (a.width ?? 0) * (a.height ?? 0)
        const areaB = (b.width ?? 0) * (b.height ?? 0)
        return areaB - areaA || a.sortOrder - b.sortOrder || b.id - a.id
      }
      return a.sortOrder - b.sortOrder || b.id - a.id
    })

    return sorted
  }, [categoryFilter, cgs, debouncedKeyword, sort])

  const viewingIndex = useMemo(() => {
    if (viewingCgId === null) {
      return -1
    }
    return filteredCgs.findIndex((item) => item.id === viewingCgId)
  }, [filteredCgs, viewingCgId])

  const viewingCg = viewingIndex >= 0 ? filteredCgs[viewingIndex] : null

  const goPrevCg = useCallback(() => {
    if (filteredCgs.length <= 1 || viewingIndex < 0) {
      return
    }
    const prevIndex = (viewingIndex - 1 + filteredCgs.length) % filteredCgs.length
    setViewingCgId(filteredCgs[prevIndex].id)
  }, [filteredCgs, viewingIndex])

  const goNextCg = useCallback(() => {
    if (filteredCgs.length <= 1 || viewingIndex < 0) {
      return
    }
    const nextIndex = (viewingIndex + 1) % filteredCgs.length
    setViewingCgId(filteredCgs[nextIndex].id)
  }, [filteredCgs, viewingIndex])

  const invalidateFolder = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['cg-folder', gameId] }),
      queryClient.invalidateQueries({ queryKey: ['cg-folders'] }),
      queryClient.invalidateQueries({ queryKey: ['game-cgs', gameId] }),
    ])
  }, [gameId, queryClient])

  const handleRefreshAndLocalize = useCallback(async () => {
    if (!validGameId) {
      return
    }
    setIsLocalizing(true)
    try {
      await folderQuery.refetch()
      const result = await localizeGameCgsApi(gameId)
      if (result.localized > 0) {
        await invalidateFolder()
        toast.success(`已刷新并本地化 ${result.localized} 张 CG 图片`)
      } else if (result.failed > 0) {
        toast.warning(`已刷新，${result.failed} 张远程图片本地化失败`)
      } else {
        toast.success('CG 列表已刷新')
      }
    } catch (error) {
      toast.error(getCgErrorMessage(error, '刷新 CG 列表失败'))
    } finally {
      setIsLocalizing(false)
    }
  }, [folderQuery, gameId, invalidateFolder, validGameId])

  const confirmDeleteSingle = useCallback(async () => {
    if (!deleteTarget) {
      return
    }
    const deletingId = deleteTarget.id
    setIsDeleting(true)
    try {
      await deleteCgApi(deletingId)
      if (viewingCgId === deletingId) {
        setViewingCgId(null)
      }
      setDeleteTarget(null)
      await invalidateFolder()
      toast.success('CG 已删除')
    } catch (error) {
      toast.error(getCgErrorMessage(error, '删除 CG 失败'))
    } finally {
      setIsDeleting(false)
    }
  }, [deleteTarget, invalidateFolder, viewingCgId])

  const confirmClearAll = useCallback(async () => {
    if (!validGameId) {
      return
    }
    setIsClearing(true)
    try {
      await clearGameCgsApi(gameId)
      setViewingCgId(null)
      setClearDialogOpen(false)
      await invalidateFolder()
      toast.success('已清空当前游戏的全部 CG')
    } catch (error) {
      toast.error(getCgErrorMessage(error, '清空 CG 失败'))
    } finally {
      setIsClearing(false)
    }
  }, [gameId, invalidateFolder, validGameId])

  return {
    isEditMode,
    setIsEditMode,
    game,
    cgs,
    filteredCgs,
    keywordInput,
    setKeywordInput,
    categoryFilter,
    setCategoryFilter,
    sort,
    setSort,
    hasActiveFilter: Boolean(debouncedKeyword) || categoryFilter !== 'all',
    isLoading: folderQuery.isLoading,
    isRefetching: folderQuery.isRefetching,
    isError: folderQuery.isError,
    errorMessage: folderQuery.error ? getCgErrorMessage(folderQuery.error, '加载游戏 CG 失败') : '',
    refetch: () => void folderQuery.refetch(),
    viewingCg,
    viewingIndex,
    setViewingCgId,
    goPrevCg,
    goNextCg,
    editingCg,
    setEditingCg,
    importDialogOpen,
    setImportDialogOpen,
    deleteTarget,
    setDeleteTarget,
    clearDialogOpen,
    setClearDialogOpen,
    isDeleting,
    isClearing,
    isLocalizing,
    isApplyingMedia,
    handleRefreshAndLocalize,
    handleApplyToGame,
    confirmDeleteSingle,
    confirmClearAll,
    invalidateFolder,
  }
}
