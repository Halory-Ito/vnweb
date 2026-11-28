'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAtomValue } from 'jotai'
import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

import { showNsfwAtom } from '@/atom/global'
import {
  getCharacterImportCandidatesApi,
  importGameCharactersApi,
} from '@/features/character/character-api'
import {
  getCharacterErrorMessage,
  getGameFolderTitle,
  type CharacterImportBindingFilter,
  type CharacterImportStatusFilter,
} from '@/features/character/lib/character-format'
import { useEnabledPlatforms } from '@/hooks/use-enabled-platforms'
import { getCharacterProviders } from '@/lib/providers'
import { isPlatformVisibilityKey } from '@/lib/settings/platform-visibility'

import type { CharacterSyncMode } from '@/types/character'

export type CharacterBatchImportIssue = {
  gameId: number
  title: string
  reason: string
}

export type CharacterBatchImportProgress = {
  current: number
  total: number
  currentGameTitle: string
  importedGames: number
  skippedGames: number
  failedGames: number
  totalCharacters: number
  issues: CharacterBatchImportIssue[]
}

type UseCharacterBatchImportOptions = {
  open: boolean
  onCompleted?: () => Promise<void> | void
}

export function useCharacterBatchImport({ open, onCompleted }: UseCharacterBatchImportOptions) {
  const queryClient = useQueryClient()
  const showNsfw = useAtomValue(showNsfwAtom)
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

  const candidatesQuery = useQuery({
    queryKey: ['character-import-candidates', showNsfw],
    queryFn: () => getCharacterImportCandidatesApi(showNsfw),
    enabled: open,
  })

  const candidates = useMemo(() => candidatesQuery.data?.items ?? [], [candidatesQuery.data])

  const [selectedSource, setSelectedSource] = useState('')
  const [keyword, setKeyword] = useState('')
  const [bindingFilter, setBindingFilter] = useState<CharacterImportBindingFilter>('all')
  const [statusFilter, setStatusFilter] = useState<CharacterImportStatusFilter>('all')
  const [selectedGameIds, setSelectedGameIds] = useState<number[]>([])
  const [autoSearch, setAutoSearch] = useState(true)
  const [saveImagesToLocal, setSaveImagesToLocal] = useState(true)
  const [syncMode, setSyncMode] = useState<CharacterSyncMode>('merge')
  const [isImporting, setIsImporting] = useState(false)
  const [isStopping, setIsStopping] = useState(false)
  const [progress, setProgress] = useState<CharacterBatchImportProgress | null>(null)
  const cancelRef = useRef(false)

  const activeSource = characterProviders.some((p) => p.sourceId === selectedSource)
    ? selectedSource
    : (characterProviders[0]?.sourceId ?? '')

  const filteredCandidates = useMemo(() => {
    const trimmed = keyword.trim().toLowerCase()
    return candidates.filter((item) => {
      if (
        trimmed &&
        !item.gameName.toLowerCase().includes(trimmed) &&
        !item.gameNameCn.toLowerCase().includes(trimmed)
      ) {
        return false
      }

      if (bindingFilter === 'bound' && (!activeSource || !item.bindings[activeSource])) {
        return false
      }
      if (bindingFilter === 'unbound' && Boolean(activeSource && item.bindings[activeSource])) {
        return false
      }

      if (statusFilter === 'imported' && item.characterCount === 0) {
        return false
      }
      if (statusFilter === 'unimported' && item.characterCount > 0) {
        return false
      }

      return true
    })
  }, [candidates, keyword, activeSource, bindingFilter, statusFilter])

  const unimportedCount = useMemo(
    () => candidates.filter((item) => item.characterCount === 0).length,
    [candidates],
  )

  const toggleGame = useCallback((gameId: number) => {
    setSelectedGameIds((prev) =>
      prev.includes(gameId) ? prev.filter((id) => id !== gameId) : [...prev, gameId],
    )
  }, [])

  const selectUnimported = useCallback(() => {
    setSelectedGameIds(
      candidates.filter((item) => item.characterCount === 0).map((item) => item.gameId),
    )
  }, [candidates])

  const selectAllFiltered = useCallback(() => {
    setSelectedGameIds((prev) => {
      const next = new Set(prev)
      for (const item of filteredCandidates) {
        next.add(item.gameId)
      }
      return Array.from(next)
    })
  }, [filteredCandidates])

  const clearSelection = useCallback(() => {
    setSelectedGameIds([])
  }, [])

  const stopImport = useCallback(() => {
    cancelRef.current = true
    setIsStopping(true)
  }, [])

  const startImport = useCallback(async () => {
    if (!activeSource) {
      toast.error('请先在「设置 → 平台」开启至少一个角色数据源')
      return
    }

    const selectedSet = new Set(selectedGameIds)
    const targets = candidates.filter((item) => selectedSet.has(item.gameId))
    if (!targets.length) {
      toast.error('请至少选择一款要导入角色的游戏')
      return
    }

    cancelRef.current = false
    setIsImporting(true)
    setIsStopping(false)

    let importedGames = 0
    let skippedGames = 0
    let failedGames = 0
    let totalCharacters = 0
    const issues: CharacterBatchImportIssue[] = []
    let stoppedEarly = false

    setProgress({
      current: 0,
      total: targets.length,
      currentGameTitle: getGameFolderTitle(targets[0].gameName, targets[0].gameNameCn),
      importedGames: 0,
      skippedGames: 0,
      failedGames: 0,
      totalCharacters: 0,
      issues: [],
    })

    for (let index = 0; index < targets.length; index++) {
      if (cancelRef.current) {
        stoppedEarly = true
        break
      }

      const item = targets[index]
      const title = getGameFolderTitle(item.gameName, item.gameNameCn)

      setProgress({
        current: index + 1,
        total: targets.length,
        currentGameTitle: title,
        importedGames,
        skippedGames,
        failedGames,
        totalCharacters,
        issues: [...issues],
      })

      try {
        const result = await importGameCharactersApi({
          gameId: item.gameId,
          source: activeSource,
          autoSearch,
          saveImagesToLocal,
          syncMode,
        })

        if (result.status === 'imported') {
          importedGames += 1
          totalCharacters += result.total
          void queryClient.invalidateQueries({ queryKey: ['character-folders'] })
        } else {
          skippedGames += 1
          issues.push({
            gameId: item.gameId,
            title,
            reason: result.reason || '已跳过',
          })
        }
      } catch (error) {
        failedGames += 1
        issues.push({
          gameId: item.gameId,
          title,
          reason: getCharacterErrorMessage(error, '导入失败'),
        })
      }

      setProgress({
        current: index + 1,
        total: targets.length,
        currentGameTitle: title,
        importedGames,
        skippedGames,
        failedGames,
        totalCharacters,
        issues: [...issues],
      })
    }

    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['character-folders'] }),
      queryClient.invalidateQueries({ queryKey: ['character-folder'] }),
      queryClient.invalidateQueries({ queryKey: ['game-characters'] }),
      queryClient.invalidateQueries({ queryKey: ['character-import-candidates'] }),
      queryClient.invalidateQueries({ queryKey: ['game'] }),
    ])
    await onCompleted?.()

    setIsImporting(false)
    setIsStopping(false)

    const summaryText = `导入 ${importedGames} 款游戏（${totalCharacters} 名角色），跳过 ${skippedGames} 款，失败 ${failedGames} 款`
    if (stoppedEarly) {
      toast.info(`已停止导入：${summaryText}`)
    } else if (failedGames > 0 && importedGames === 0) {
      toast.error(`导入失败：${summaryText}`)
    } else {
      toast.success(`批量导入完成：${summaryText}`)
    }
  }, [
    activeSource,
    autoSearch,
    candidates,
    onCompleted,
    queryClient,
    saveImagesToLocal,
    selectedGameIds,
    syncMode,
  ])

  return {
    characterProviders,
    activeSource,
    setSelectedSource,
    candidates,
    filteredCandidates,
    keyword,
    setKeyword,
    bindingFilter,
    setBindingFilter,
    statusFilter,
    setStatusFilter,
    selectedGameIds,
    unimportedCount,
    autoSearch,
    setAutoSearch,
    saveImagesToLocal,
    setSaveImagesToLocal,
    syncMode,
    setSyncMode,
    isLoading: candidatesQuery.isLoading,
    isError: candidatesQuery.isError,
    errorMessage: candidatesQuery.error
      ? getCharacterErrorMessage(candidatesQuery.error, '加载游戏列表失败')
      : '',
    refetchCandidates: () => void candidatesQuery.refetch(),
    isImporting,
    isStopping,
    progress,
    toggleGame,
    selectUnimported,
    selectAllFiltered,
    clearSelection,
    startImport,
    stopImport,
  }
}
