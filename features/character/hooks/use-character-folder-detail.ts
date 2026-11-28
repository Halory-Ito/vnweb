'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAtom } from 'jotai'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { clearVndbCharactersByGameId, localizeCharacterImages } from '@/api'
import { deleteCharacterApi, getCharacterFolderDetailApi } from '@/features/character/character-api'
import { getCharacterErrorMessage } from '@/features/character/lib/character-format'
import { characterEditModeAtom } from '@/features/character/lib/character-mode-atom'
import { useDebounce } from '@/hooks/use-debounce'

import type { CharacterRecord } from '@/types/character'

export function useCharacterFolderDetail(gameId: number) {
  const queryClient = useQueryClient()
  const [isEditMode, setIsEditMode] = useAtom(characterEditModeAtom)
  const validGameId = Number.isInteger(gameId) && gameId > 0

  const [keywordInput, setKeywordInput] = useState('')
  const debouncedKeyword = useDebounce(keywordInput.trim().toLowerCase(), 200)

  const [viewingCharacterId, setViewingCharacterId] = useState<number | null>(null)
  const [formDialog, setFormDialog] = useState<{
    open: boolean
    editing: CharacterRecord | null
  }>({ open: false, editing: null })
  const [syncDialogOpen, setSyncDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<CharacterRecord | null>(null)
  const [clearDialogOpen, setClearDialogOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isClearing, setIsClearing] = useState(false)
  const [isLocalizing, setIsLocalizing] = useState(false)

  const folderQuery = useQuery({
    queryKey: ['character-folder', gameId],
    queryFn: () => getCharacterFolderDetailApi(gameId),
    enabled: validGameId,
  })

  const game = folderQuery.data?.game ?? null
  const characters = useMemo(
    () => folderQuery.data?.characters ?? [],
    [folderQuery.data?.characters],
  )

  const filteredCharacters = useMemo(() => {
    if (!debouncedKeyword) {
      return characters
    }
    return characters.filter(
      (item) =>
        item.name.toLowerCase().includes(debouncedKeyword) ||
        item.original.toLowerCase().includes(debouncedKeyword) ||
        item.description.toLowerCase().includes(debouncedKeyword),
    )
  }, [characters, debouncedKeyword])

  const viewingIndex = useMemo(() => {
    if (viewingCharacterId === null) {
      return -1
    }
    return filteredCharacters.findIndex((item) => item.id === viewingCharacterId)
  }, [filteredCharacters, viewingCharacterId])

  const viewingCharacter = viewingIndex >= 0 ? filteredCharacters[viewingIndex] : null

  const goPrevCharacter = useCallback(() => {
    if (filteredCharacters.length <= 1 || viewingIndex < 0) {
      return
    }
    const prevIndex = (viewingIndex - 1 + filteredCharacters.length) % filteredCharacters.length
    setViewingCharacterId(filteredCharacters[prevIndex].id)
  }, [filteredCharacters, viewingIndex])

  const goNextCharacter = useCallback(() => {
    if (filteredCharacters.length <= 1 || viewingIndex < 0) {
      return
    }
    const nextIndex = (viewingIndex + 1) % filteredCharacters.length
    setViewingCharacterId(filteredCharacters[nextIndex].id)
  }, [filteredCharacters, viewingIndex])

  const invalidateFolder = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['character-folder', gameId] }),
      queryClient.invalidateQueries({ queryKey: ['character-folders'] }),
      queryClient.invalidateQueries({ queryKey: ['game-characters', gameId] }),
      queryClient.invalidateQueries({ queryKey: ['vndb-character'] }),
    ])
  }, [gameId, queryClient])

  const handleRefreshAndLocalize = useCallback(async () => {
    if (!validGameId) {
      return
    }
    setIsLocalizing(true)
    try {
      await folderQuery.refetch()
      const result = await localizeCharacterImages(gameId)
      if (result.localized > 0) {
        await invalidateFolder()
        toast.success(`已刷新并本地化 ${result.localized} 张角色图片`)
      } else {
        toast.success('角色列表已刷新')
      }
    } catch (error) {
      toast.error(getCharacterErrorMessage(error, '刷新角色列表失败'))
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
      await deleteCharacterApi(deletingId)
      if (viewingCharacterId === deletingId) {
        setViewingCharacterId(null)
      }
      setDeleteTarget(null)
      await invalidateFolder()
      toast.success('角色已删除')
    } catch (error) {
      toast.error(getCharacterErrorMessage(error, '删除角色失败'))
    } finally {
      setIsDeleting(false)
    }
  }, [deleteTarget, invalidateFolder, viewingCharacterId])

  const confirmClearAll = useCallback(async () => {
    if (!validGameId) {
      return
    }
    setIsClearing(true)
    try {
      await clearVndbCharactersByGameId(gameId)
      setViewingCharacterId(null)
      setClearDialogOpen(false)
      await invalidateFolder()
      toast.success('已清空当前游戏的全部角色')
    } catch (error) {
      toast.error(getCharacterErrorMessage(error, '清空角色失败'))
    } finally {
      setIsClearing(false)
    }
  }, [gameId, invalidateFolder, validGameId])

  return {
    isEditMode,
    setIsEditMode,
    game,
    characters,
    filteredCharacters,
    keywordInput,
    setKeywordInput,
    hasSearchKeyword: Boolean(debouncedKeyword),
    isLoading: folderQuery.isLoading,
    isRefetching: folderQuery.isRefetching,
    isError: folderQuery.isError,
    errorMessage: folderQuery.error
      ? getCharacterErrorMessage(folderQuery.error, '加载游戏角色失败')
      : '',
    refetch: () => void folderQuery.refetch(),
    viewingCharacter,
    viewingIndex,
    setViewingCharacterId,
    goPrevCharacter,
    goNextCharacter,
    formDialog,
    openCreateDialog: () => setFormDialog({ open: true, editing: null }),
    openEditDialog: (character: CharacterRecord) =>
      setFormDialog({ open: true, editing: character }),
    closeFormDialog: () => setFormDialog({ open: false, editing: null }),
    syncDialogOpen,
    setSyncDialogOpen,
    deleteTarget,
    setDeleteTarget,
    clearDialogOpen,
    setClearDialogOpen,
    isDeleting,
    isClearing,
    isLocalizing,
    handleRefreshAndLocalize,
    confirmDeleteSingle,
    confirmClearAll,
    invalidateFolder,
  }
}
