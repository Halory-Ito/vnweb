'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { getGameCardList } from '@/api'
import {
  getGuideApi,
  importGuideApi,
  validateGuideJson,
  type GuideSearchResult,
} from '@/features/guide/guide-api'

export function useImportGuide() {
  const queryClient = useQueryClient()

  const [open, setOpen] = useState(false)
  const [selectedGameId, setSelectedGameId] = useState<string>('')

  const [jsonText, setJsonText] = useState('')
  const [jsonError, setJsonError] = useState<string | null>(null)
  const [jsonGuide, setJsonGuide] = useState<GuideSearchResult | null>(null)

  const [isImporting, setIsImporting] = useState(false)
  const [isOverwriteAlertOpen, setIsOverwriteAlertOpen] = useState(false)
  const [pendingImport, setPendingImport] = useState<{
    gameId: number
    guide: GuideSearchResult
    gameCover: string
  } | null>(null)

  const { data: gameCards = [] } = useQuery({
    queryKey: ['game-cards'],
    queryFn: () => getGameCardList(),
    enabled: open,
  })

  const selectedGameTitle = useMemo(
    () => gameCards.find((game) => game.id === selectedGameId)?.title || '',
    [gameCards, selectedGameId],
  )

  const resetForm = useCallback(() => {
    setJsonText('')
    setJsonError(null)
    setJsonGuide(null)

    setSelectedGameId('')
    setPendingImport(null)
    setIsOverwriteAlertOpen(false)
  }, [])

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setOpen(nextOpen)
      if (!nextOpen) {
        resetForm()
      }
    },
    [resetForm],
  )

  const handleJsonTextChange = useCallback((text: string) => {
    setJsonText(text)

    if (!text.trim()) {
      setJsonError(null)
      setJsonGuide(null)
      return
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(text)
    } catch {
      setJsonError('JSON 格式错误，请检查语法')
      setJsonGuide(null)
      return
    }

    try {
      const guide = validateGuideJson(parsed)
      setJsonError(null)
      setJsonGuide(guide)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'JSON 数据结构不符合攻略格式'
      setJsonError(message)
      setJsonGuide(null)
    }
  }, [])

  const canImport = useMemo(() => Boolean(selectedGameId && jsonGuide), [selectedGameId, jsonGuide])

  const executeImport = useCallback(
    async (params: { gameId: number; guide: GuideSearchResult; overwrite: boolean }) => {
      setIsImporting(true)
      try {
        await importGuideApi(params)

        toast.success(params.overwrite ? '攻略覆盖成功' : '攻略导入成功')
        queryClient.invalidateQueries({ queryKey: ['guide-list'] })
        queryClient.invalidateQueries({ queryKey: ['guide', params.gameId] })
        setOpen(false)
        resetForm()
      } catch (error) {
        console.error('导入攻略失败:', error)
        toast.error('导入攻略失败，请稍后重试')
      } finally {
        setIsImporting(false)
      }
    },
    [queryClient, resetForm],
  )

  const handleImport = useCallback(async () => {
    if (!canImport || !jsonGuide) {
      toast.error('请填写有效的攻略 JSON 并选择游戏')
      return
    }

    const selectedGame = gameCards.find((game) => game.id === selectedGameId)
    const gameCover = selectedGame?.cover || ''
    const gameId = Number(selectedGameId)

    try {
      const existingGuide = await getGuideApi(gameId)
      if (existingGuide) {
        setPendingImport({ gameId, guide: { ...jsonGuide, cover: gameCover }, gameCover })
        setIsOverwriteAlertOpen(true)
        return
      }

      await executeImport({ gameId, guide: { ...jsonGuide, cover: gameCover }, overwrite: false })
    } catch (error) {
      console.error('检查已有攻略失败:', error)
      toast.error('检查游戏攻略状态失败，请稍后重试')
    }
  }, [canImport, gameCards, jsonGuide, selectedGameId, executeImport])

  const confirmOverwrite = useCallback(async () => {
    if (!pendingImport) return

    setIsOverwriteAlertOpen(false)
    await executeImport({
      gameId: pendingImport.gameId,
      guide: pendingImport.guide,
      overwrite: true,
    })
  }, [executeImport, pendingImport])

  return {
    open,
    setOpen: handleOpenChange,
    selectedGameId,
    setSelectedGameId,
    gameCards,
    jsonText,
    jsonError,
    jsonGuide,
    setJsonText: handleJsonTextChange,
    isImporting,
    canImport,
    handleImport,
    isOverwriteAlertOpen,
    setIsOverwriteAlertOpen,
    confirmOverwrite,
    selectedGameTitle,
  }
}
