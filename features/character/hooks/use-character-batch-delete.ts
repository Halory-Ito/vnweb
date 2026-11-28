'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'

import { batchDeleteCharactersApi } from '@/features/character/character-api'
import { getCharacterErrorMessage } from '@/features/character/lib/character-format'

type UseCharacterBatchDeleteOptions = {
  gameId: number
  onDeleted?: (deletedIds: number[]) => Promise<void> | void
}

export function useCharacterBatchDelete({ gameId, onDeleted }: UseCharacterBatchDeleteOptions) {
  const queryClient = useQueryClient()
  const [selectionMode, setSelectionMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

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
      const result = await batchDeleteCharactersApi(targetIds)
      setSelectedIds([])
      setSelectionMode(false)
      setConfirmOpen(false)

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['character-folder', gameId] }),
        queryClient.invalidateQueries({ queryKey: ['character-folders'] }),
        queryClient.invalidateQueries({ queryKey: ['game-characters', gameId] }),
        queryClient.invalidateQueries({ queryKey: ['vndb-character'] }),
      ])

      await onDeleted?.(targetIds)
      toast.success(`已删除 ${result.deletedCount} 名角色`)
    } catch (error) {
      toast.error(getCharacterErrorMessage(error, '批量删除角色失败'))
    } finally {
      setIsDeleting(false)
    }
  }, [gameId, onDeleted, queryClient, selectedIds])

  return {
    selectionMode,
    selectedIds,
    selectedCount: selectedIds.length,
    confirmOpen,
    setConfirmOpen,
    isDeleting,
    toggleSelectionMode,
    toggleSelect,
    selectAll,
    clearSelection,
    requestDelete,
    confirmBatchDelete,
  }
}
