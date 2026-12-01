'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'

import { batchDeleteCgsApi, batchUpdateCgCategoryApi } from '@/features/cg/cg-api'
import { getCgCategoryLabel, getCgErrorMessage } from '@/features/cg/lib/cg-format'

type UseCgBatchActionsOptions = {
  gameId: number
  onDeleted?: (deletedIds: number[]) => Promise<void> | void
}

export function useCgBatchActions({ gameId, onDeleted }: UseCgBatchActionsOptions) {
  const queryClient = useQueryClient()
  const [selectionMode, setSelectionMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isUpdatingCategory, setIsUpdatingCategory] = useState(false)

  const invalidateCgQueries = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['cg-folder', gameId] }),
      queryClient.invalidateQueries({ queryKey: ['cg-folders'] }),
      queryClient.invalidateQueries({ queryKey: ['game-cgs', gameId] }),
    ])
  }, [gameId, queryClient])

  const toggleSelectionMode = useCallback(() => {
    setSelectionMode((prev) => {
      if (prev) {
        setSelectedIds([])
      }
      return !prev
    })
  }, [])

  const toggleSelect = useCallback((id: number) => {
    setSelectionMode(true)
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }, [])

  const selectAll = useCallback((ids: number[]) => {
    setSelectionMode(true)
    setSelectedIds(ids)
  }, [])

  const clearSelection = useCallback(() => {
    setSelectedIds([])
    setSelectionMode(false)
  }, [])

  const requestDelete = useCallback(() => {
    if (selectedIds.length > 0) {
      setConfirmOpen(true)
    }
  }, [selectedIds.length])

  const confirmBatchDelete = useCallback(async () => {
    if (!selectedIds.length) {
      return
    }
    const targetIds = [...selectedIds]
    setIsDeleting(true)
    try {
      const result = await batchDeleteCgsApi(targetIds)
      setSelectedIds([])
      setSelectionMode(false)
      setConfirmOpen(false)
      await invalidateCgQueries()
      await onDeleted?.(targetIds)
      toast.success(`已删除 ${result.deletedCount} 张 CG`)
    } catch (error) {
      toast.error(getCgErrorMessage(error, '批量删除 CG 失败'))
    } finally {
      setIsDeleting(false)
    }
  }, [invalidateCgQueries, onDeleted, selectedIds])

  const applyBatchCategory = useCallback(
    async (category: string) => {
      if (!selectedIds.length) {
        return
      }
      setIsUpdatingCategory(true)
      try {
        const result = await batchUpdateCgCategoryApi(selectedIds, category)
        await invalidateCgQueries()
        const label = category ? getCgCategoryLabel(category) : '未分类'
        toast.success(`已将 ${result.updatedCount} 张 CG 设为「${label}」`)
      } catch (error) {
        toast.error(getCgErrorMessage(error, '批量修改分类失败'))
      } finally {
        setIsUpdatingCategory(false)
      }
    },
    [invalidateCgQueries, selectedIds],
  )

  return {
    selectionMode,
    selectedIds,
    selectedCount: selectedIds.length,
    confirmOpen,
    setConfirmOpen,
    isDeleting,
    isUpdatingCategory,
    isBusy: isDeleting || isUpdatingCategory,
    toggleSelectionMode,
    toggleSelect,
    selectAll,
    clearSelection,
    requestDelete,
    confirmBatchDelete,
    applyBatchCategory,
  }
}
