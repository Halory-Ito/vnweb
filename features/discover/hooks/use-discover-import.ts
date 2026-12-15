'use client'

import { type InfiniteData, useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'

import { bindDiscoverGameApi } from '../discover-api'
import { recordActivityQueryKey } from '@/api/record'
import { useImportEditor } from '@/features/game/hooks/use-import-editor'
import { createGameInfoApi, getGameInfoByIdApi } from '@/features/game/import-api'

import type { DiscoverItem, DiscoverResponse } from '../types'
import type { GameInfo } from '@/types/game'

function itemKey(provider: DiscoverItem['provider'], id: string) {
  return `${provider}:${id}`
}

function getImportErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const message = error.response?.data?.error
    if (typeof message === 'string' && message.trim()) return message
  }
  if (error instanceof Error && error.message.trim()) return error.message
  return '导入失败，请稍后重试'
}

export function useDiscoverImport() {
  const queryClient = useQueryClient()
  const [importingKeys, setImportingKeys] = useState<Set<string>>(() => new Set())
  const [importedMap, setImportedMap] = useState<Record<string, number>>({})

  const markGameLinked = useCallback(
    (item: DiscoverItem, localGameId: number) => {
      const key = itemKey(item.provider, item.id)
      setImportedMap((prev) => ({ ...prev, [key]: localGameId }))
      queryClient.setQueriesData<InfiniteData<DiscoverResponse>>(
        { queryKey: ['discover', 'infinite', item.provider] },
        (old) => {
          if (!old) return old
          return {
            ...old,
            pages: old.pages.map((page) => {
              if (!page.items.some((entry) => entry.id === item.id)) return page
              return {
                ...page,
                items: page.items.map((entry) =>
                  entry.id === item.id ? { ...entry, localGameId } : entry,
                ),
              }
            }),
          }
        },
      )
    },
    [queryClient],
  )

  const importGame = useCallback(
    async (item: DiscoverItem, gameInfo: GameInfo): Promise<number | null> => {
      const key = itemKey(item.provider, item.id)
      if (importingKeys.has(key)) return null

      setImportingKeys((prev) => {
        const next = new Set(prev)
        next.add(key)
        return next
      })

      try {
        const result = await createGameInfoApi(gameInfo, {
          provider: item.provider,
          externalId: item.id,
        })
        const createdId = result.data?.id ?? null

        if (createdId) {
          markGameLinked(item, createdId)
        }

        await Promise.all(
          [['game'], ['game-cards'], ['game-sidebar'], recordActivityQueryKey].map((queryKey) =>
            queryClient.invalidateQueries({ queryKey }),
          ),
        )

        toast.success(`已导入「${item.title}」`)
        return createdId
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 409) {
          void queryClient.invalidateQueries({ queryKey: ['discover'] })
        }
        toast.error(getImportErrorMessage(error))
        return null
      } finally {
        setImportingKeys((prev) => {
          const next = new Set(prev)
          next.delete(key)
          return next
        })
      }
    },
    [importingKeys, markGameLinked, queryClient],
  )

  const bindGame = useCallback(
    async (item: DiscoverItem, localGameId: number, localGameTitle: string): Promise<boolean> => {
      const key = itemKey(item.provider, item.id)
      if (importingKeys.has(key)) return false

      setImportingKeys((prev) => {
        const next = new Set(prev)
        next.add(key)
        return next
      })

      try {
        await bindDiscoverGameApi({
          gameId: localGameId,
          provider: item.provider,
          externalId: item.id,
        })
        markGameLinked(item, localGameId)
        await Promise.all(
          [['game'], ['game-sidebar']].map((queryKey) =>
            queryClient.invalidateQueries({ queryKey }),
          ),
        )
        toast.success(`已绑定到「${localGameTitle}」`)
        return true
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 409) {
          void queryClient.invalidateQueries({ queryKey: ['discover'] })
        }
        toast.error(getImportErrorMessage(error))
        return false
      } finally {
        setImportingKeys((prev) => {
          const next = new Set(prev)
          next.delete(key)
          return next
        })
      }
    },
    [importingKeys, markGameLinked, queryClient],
  )

  const isImporting = useCallback(
    (item: DiscoverItem) => importingKeys.has(itemKey(item.provider, item.id)),
    [importingKeys],
  )

  const getLocalGameId = useCallback(
    (item: DiscoverItem) =>
      item.localGameId ?? importedMap[itemKey(item.provider, item.id)] ?? null,
    [importedMap],
  )

  const [editing, setEditing] = useState<DiscoverItem | null>(null)
  const editor = useImportEditor(async (info) => {
    if (!editing || isImporting(editing)) return
    if (await importGame(editing, info)) setEditing(null)
  })
  const prepare = useMutation({
    mutationFn: async (item: DiscoverItem) => {
      const info = await getGameInfoByIdApi(item.id, item.provider, 'library-import')
      if (!info) throw new Error('未获取到完整的游戏元数据')
      return info
    },
    onSuccess: (info, item) => {
      editor.loadEditor(info)
      setEditing(item)
    },
    onError: (error) => toast.error(getImportErrorMessage(error)),
  })

  return {
    editor: {
      ...editor,
      editDialogOpen: editing !== null,
      setEditDialogOpen: (open: boolean) => {
        if (!open) setEditing(null)
      },
      isSaving: editing !== null && isImporting(editing),
    },
    prepareImport: prepare.mutate,
    isPreparing: prepare.isPending,
    bindGame,
    isImporting,
    getLocalGameId,
  }
}
