'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { getGameById, syncVndbCharactersByGameId, updateGameInfoById } from '@/api'
import {
  formatCharacterProviderName,
  getCharacterErrorMessage,
} from '@/features/character/lib/character-format'
import { useEnabledPlatforms } from '@/hooks/use-enabled-platforms'
import { parseExternalSourceIds } from '@/lib/external-source-ids'
import { getCharacterProviders } from '@/lib/providers'
import { isPlatformVisibilityKey } from '@/lib/settings/platform-visibility'

import type {
  CharacterGameBinding,
  CharacterSyncMode,
  CharacterSyncSource,
} from '@/types/character'

type UseCharacterSyncOptions = {
  open: boolean
  gameId: number | null
  initialBindings?: CharacterGameBinding[]
  onSynced?: () => Promise<void> | void
  onClose: () => void
}

export function useCharacterSync({
  open,
  gameId,
  initialBindings,
  onSynced,
  onClose,
}: UseCharacterSyncOptions) {
  const queryClient = useQueryClient()
  const { isPlatformEnabled } = useEnabledPlatforms()

  const characterProviders = useMemo(
    () =>
      getCharacterProviders().filter((provider) =>
        isPlatformVisibilityKey(provider.sourceId)
          ? isPlatformEnabled(provider.sourceId, 'character-metadata')
          : true,
      ),
    [isPlatformEnabled],
  )

  const gameDetailQuery = useQuery({
    queryKey: ['game', String(gameId ?? '')],
    queryFn: () => getGameById(String(gameId)),
    enabled: open && Boolean(gameId),
  })

  const parsedSourceIds = useMemo(
    () =>
      parseExternalSourceIds(gameDetailQuery.data?.externalSourceIds || '', { strict: false }) ??
      [],
    [gameDetailQuery.data?.externalSourceIds],
  )

  const resolveBoundId = useCallback(
    (sourceId: string) => {
      const fromDetail = parsedSourceIds.find(
        (item) => item.provider.toLowerCase() === sourceId,
      )?.externalId
      if (fromDetail) {
        return fromDetail
      }
      return (
        initialBindings?.find((item) => item.provider.trim().toLowerCase() === sourceId)
          ?.externalId || ''
      )
    },
    [initialBindings, parsedSourceIds],
  )

  const defaultSource = useMemo(() => {
    const withBinding = characterProviders.find((provider) =>
      Boolean(resolveBoundId(provider.sourceId)),
    )
    return withBinding?.sourceId || characterProviders[0]?.sourceId || ''
  }, [characterProviders, resolveBoundId])

  const [selectedSourceState, setSelectedSourceState] = useState<{
    gameId: number | null
    value: string
  }>({ gameId: null, value: '' })

  const [gameIdInputState, setGameIdInputState] = useState<{
    key: string
    value: string
  }>({ key: '', value: '' })

  const [saveImagesToLocal, setSaveImagesToLocal] = useState(true)
  const [syncMode, setSyncMode] = useState<CharacterSyncMode>('merge')
  const [isSyncing, setIsSyncing] = useState(false)

  const activeSource =
    selectedSourceState.gameId === gameId &&
    characterProviders.some((p) => p.sourceId === selectedSourceState.value)
      ? selectedSourceState.value
      : defaultSource

  const inputKey = `${gameId ?? ''}:${activeSource}`
  const gameIdInput =
    gameIdInputState.key === inputKey ? gameIdInputState.value : resolveBoundId(activeSource)

  const setSelectedSource = useCallback(
    (sourceId: string) => {
      setSelectedSourceState({ gameId, value: sourceId })
      setGameIdInputState({
        key: `${gameId ?? ''}:${sourceId}`,
        value: resolveBoundId(sourceId),
      })
    },
    [gameId, resolveBoundId],
  )

  const setGameIdInput = useCallback(
    (value: string) => {
      setGameIdInputState({ key: inputKey, value })
    },
    [inputKey],
  )

  const activeProvider = characterProviders.find((p) => p.sourceId === activeSource) ?? null

  const submitSync = useCallback(async () => {
    if (!gameId) {
      return
    }
    if (!activeProvider) {
      toast.error('请先在设置中启用至少一个角色数据源')
      return
    }

    const providerName = formatCharacterProviderName(activeProvider)
    const raw = gameIdInput.trim()
    if (!raw) {
      toast.error(`请输入 ${providerName} 游戏 ID`)
      return
    }

    const normalized = activeProvider.normalizeExternalId(raw)
    if (!normalized) {
      toast.error(`${providerName} 游戏 ID 格式错误：${raw}`)
      return
    }

    const nextSourceIds = [
      ...parsedSourceIds.filter((item) => item.provider.toLowerCase() !== activeProvider.sourceId),
      { provider: activeProvider.sourceId, externalId: normalized },
    ]
    const sourcePayload = nextSourceIds
      .map((item) => `${item.provider}:${item.externalId}`)
      .join(';')

    setIsSyncing(true)
    try {
      await updateGameInfoById(gameId, {
        externalSourceIds: sourcePayload,
      })

      const result = await syncVndbCharactersByGameId(gameId, {
        source: activeProvider.sourceId as CharacterSyncSource,
        saveImagesToLocal,
        syncMode,
      })

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['game', String(gameId)] }),
        queryClient.invalidateQueries({ queryKey: ['game'] }),
        queryClient.invalidateQueries({ queryKey: ['game-characters', gameId] }),
        queryClient.invalidateQueries({ queryKey: ['character-folder', gameId] }),
        queryClient.invalidateQueries({ queryKey: ['character-folders'] }),
        queryClient.invalidateQueries({ queryKey: ['game-cards'] }),
        queryClient.invalidateQueries({ queryKey: ['game-sidebar'] }),
      ])

      await onSynced?.()
      onClose()
      if (result.total === 0) {
        toast.info('未从该数据源获取到角色信息')
      } else if (syncMode === 'replace' && (result.removed ?? 0) > 0) {
        toast.success(
          `覆盖同步完成：共 ${result.total} 名角色（替换移除 ${result.removed} 条旧记录）`,
        )
      } else {
        toast.success(
          `同步完成：共 ${result.total} 名角色（新增 ${result.inserted}，更新 ${result.updated}）`,
        )
      }
    } catch (error) {
      toast.error(getCharacterErrorMessage(error, '同步角色信息失败'))
    } finally {
      setIsSyncing(false)
    }
  }, [
    activeProvider,
    gameId,
    gameIdInput,
    onClose,
    onSynced,
    parsedSourceIds,
    queryClient,
    saveImagesToLocal,
    syncMode,
  ])

  return {
    characterProviders,
    activeSource,
    activeProvider,
    gameIdInput,
    saveImagesToLocal,
    syncMode,
    isSyncing,
    setSelectedSource,
    setGameIdInput,
    setSaveImagesToLocal,
    setSyncMode,
    submitSync,
  }
}
