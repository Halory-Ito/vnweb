'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { toast } from 'sonner'

import { useImportEditor } from './use-import-editor'
import { recordActivityQueryKey } from '@/api/record'
import {
  createGameInfoApi,
  getGameInfoByIdApi,
  searchGameByNameApi,
  type GameSearchItem,
} from '@/features/game/import-api'
import { useMetadataProviders } from '@/hooks/use-metadata-providers'

import type { GameImportDialogProps } from '../components/import/types'
import type { GameInfo } from '@/types/game'

export function lookupErrorMessage(error: unknown, fallback: string) {
  if (!isAxiosError(error)) return fallback
  const message = error.response?.data?.error
  if (typeof message === 'string' && message.trim()) return message
  if (!error.response) return '请求失败，请检查网络连接后重试'
  return fallback
}

export function useManualImport({
  initialProvider,
  lockProvider = false,
}: Pick<GameImportDialogProps, 'initialProvider' | 'lockProvider'>) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { enabledProviders: providerOptions } = useMetadataProviders()
  const pageSize = 10
  const [gameName, setGameName] = useState<string>('')
  const [gameId, setGameId] = useState<string>('')
  const [provider, setProvider] = useState<string>(initialProvider ?? '')
  const locked = lockProvider && initialProvider
  const activeProvider =
    providerOptions.find((item) => item.value === (locked || provider))?.value ??
    (locked ? '' : (providerOptions[0]?.value ?? ''))
  const [searchDialogOpen, setSearchDialogOpen] = useState<boolean>(false)
  const [searchResultDialogOpen, setSearchResultDialogOpen] = useState<boolean>(false)
  const [editDialogOpen, setEditDialogOpen] = useState<boolean>(false)
  const [searchPage, setSearchPage] = useState<number>(1)
  const [searchTotal, setSearchTotal] = useState<number>(0)
  const [searchResults, setSearchResults] = useState<GameSearchItem[]>([])
  const { loadEditor, editableGameInfo, handleFormValueChange, handleConfirm } = useImportEditor(
    (info) => save.mutate(info),
  )
  useEffect(() => {
    setGameId('')
    loadEditor(null)
    setSearchResults([])
    setSearchTotal(0)
    setSearchPage(1)
    setSearchResultDialogOpen(false)
    setEditDialogOpen(false)
  }, [activeProvider])
  const identify = useMutation({
    networkMode: 'always',
    mutationFn: async (id: string) => ({
      res: await getGameInfoByIdApi(id, activeProvider),
      source: activeProvider,
    }),
    retry: false,
    onSuccess: ({ res, source }) => {
      if (source !== activeProvider) return
      if (!res) {
        toast.error('未找到对应的游戏信息')
        return
      }
      loadEditor(res)
      setSearchDialogOpen(false)
      setEditDialogOpen(true)
    },
    onError: (error) => {
      toast.error(lookupErrorMessage(error, '识别失败，请检查 ID 或稍后重试'))
    },
  })
  const search = useMutation({
    networkMode: 'always',
    mutationFn: async (page: number) => {
      const result = await searchGameByNameApi(
        gameName.trim(),
        activeProvider,
        (page - 1) * pageSize,
        pageSize,
      )
      return { result, page, source: activeProvider }
    },
    retry: false,
    onSuccess: ({ result, page, source }) => {
      if (source !== activeProvider) return
      if (!result.items.length) {
        toast.info('未找到相关游戏')
        return
      }
      setSearchResults(result.items)
      setSearchTotal(result.total)
      setSearchPage(page)
      setSearchResultDialogOpen(true)
    },
    onError: (error) => {
      toast.error(lookupErrorMessage(error, '搜索失败，请稍后重试'))
    },
  })
  const clearSearchResultDialog = () => {
    setSearchResults([])
    setSearchTotal(0)
    setSearchPage(1)
    setSearchResultDialogOpen(false)
  }

  const handleSelectSearchItem = (item: GameSearchItem) => {
    setGameId(item.id)
    clearSearchResultDialog()
  }

  const save = useMutation({
    mutationFn: (nextGameInfo: GameInfo) =>
      createGameInfoApi(nextGameInfo, { provider: activeProvider, externalId: gameId.trim() }),
    retry: false,
    onSuccess: async () => {
      setEditDialogOpen(false)
      await Promise.all(
        [['game'], ['game-cards'], ['game-sidebar'], recordActivityQueryKey].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      )
      router.refresh()
      toast.success('添加成功')
    },
    onError: (error) => {
      toast.error(lookupErrorMessage(error, '添加失败，请稍后重试'))
    },
  })
  return {
    gameName,
    setGameName,
    gameId,
    setGameId,
    providerOptions,
    activeProvider,
    setProvider,
    searchDialogOpen,
    setSearchDialogOpen,
    searchResultDialogOpen,
    setSearchResultDialogOpen,
    editDialogOpen,
    setEditDialogOpen,
    editableGameInfo,
    handleFormValueChange,
    handleConfirm,
    isSearching: search.isPending,
    isIdentifying: identify.isPending,
    isSaving: save.isPending,
    searchPage,
    totalPages: Math.max(1, Math.ceil(searchTotal / pageSize)),
    searchResults,
    clearSearchResultDialog,
    handleSelectSearchItem,
    loadSearchResults: search.mutate,
    handleSearchByName: () => search.mutate(1),
    handleSearchById: () => identify.mutate(gameId.trim()),
  }
}
export type ManualImportState = ReturnType<typeof useManualImport>
