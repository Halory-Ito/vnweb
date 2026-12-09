'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { useGamePlaySession } from './use-game-play-session'
import { updateGamePlayStatusById, updateGameRatingById } from '@/api'
import { recordActivityQueryKey } from '@/api/record'

import type { GameDetail } from '@/types'

function useDialogState() {
  const [open, onOpenChange] = useState(false)
  return { open, onOpenChange }
}

export function useGameInfo(game: GameDetail) {
  const title = game.nameCn || game.name
  const [playStatus, setPlayStatus] = useState(game.playStatus)
  const [rating, setRating] = useState(game.rating ?? 0)
  const settings = useDialogState()
  const playTime = useDialogState()
  const ratingDialog = useDialogState()
  const ost = useDialogState()
  const playStatusDialog = useDialogState()
  const session = useGamePlaySession(game)
  const queryClient = useQueryClient()
  const router = useRouter()

  useEffect(() => {
    setPlayStatus(game.playStatus)
    setRating(game.rating ?? 0)
  }, [game.id, game.playStatus, game.rating])

  const statusMutation = useMutation({
    mutationFn: (nextStatus: number) => updateGamePlayStatusById(game.id, nextStatus),
    onSuccess: async ({ data: { status } }) => {
      setPlayStatus(status)
      await queryClient.invalidateQueries({ queryKey: ['game', String(game.id)] })
      await queryClient.invalidateQueries({ queryKey: ['game-cards'] })
      await queryClient.invalidateQueries({ queryKey: ['game-sidebar'] })
      await queryClient.invalidateQueries({ queryKey: ['collections'] })
      await queryClient.invalidateQueries({ queryKey: recordActivityQueryKey })
      router.refresh()
      toast.success('游玩状态已更新')
    },
    onError: (error) => {
      const detail = isAxiosError<{ error?: string }>(error) ? error.response?.data : undefined
      toast.error(detail?.error || error.message || '状态更新失败')
    },
  })

  const updatePlayStatus = (nextStatus: number) => {
    statusMutation.mutate(nextStatus)
  }

  const ratingMutation = useMutation({
    mutationFn: (nextRating: number) => updateGameRatingById(game.id, nextRating),
    onSuccess: async ({ data: { rating: savedRating } }) => {
      setRating(savedRating)
      await queryClient.invalidateQueries({ queryKey: ['game', String(game.id)] })
      await queryClient.invalidateQueries({ queryKey: ['game-cards'] })
      await queryClient.invalidateQueries({ queryKey: ['game-rating-sync-availability', game.id] })
      router.refresh()
      toast.success('评分已更新')
    },
    onError: (error) => {
      const detail = isAxiosError<{ error?: string }>(error) ? error.response?.data : undefined
      toast.error(detail?.error || error.message || '更新评分失败')
    },
  })

  const totalSeconds = game.totalPlayTime + (session.isRunning ? session.sessionSeconds : 0)
  const totalPlayTimeText = `${(Math.max(0, Number(totalSeconds) || 0) / 3600).toFixed(1)} 小时`

  return {
    title,
    headerProps: {
      game,
      title,
      ...session.headerProps,
      onOpenSettings: () => settings.onOpenChange(true),
    },
    statsProps: {
      totalPlayTimeText,
      lastLaunchedAt: game.lastLaunchedAt,
      playStatus,
      rating,
      isRunning: session.isRunning,
      sessionSeconds: session.sessionSeconds,
      isUpdatingStatus: statusMutation.isPending,
      onOpenPlayTime: () => playTime.onOpenChange(true),
      onOpenRating: () => ratingDialog.onOpenChange(true),
      onOpenPlayStatus: () => playStatusDialog.onOpenChange(true),
    },
    dialogs: {
      settings: { ...settings, gameId: game.id, gameTitle: title },
      playTime: { ...playTime, gameId: game.id },
      rating: {
        ...ratingDialog,
        gameId: game.id,
        gameName: game.name || game.nameCn,
        currentRating: rating,
        onRatingChange: (nextRating: number) => ratingMutation.mutate(nextRating),
        disabled: ratingMutation.isPending,
      },
      ost: { ...ost, gameId: game.id },
      playStatus: {
        ...playStatusDialog,
        gameId: game.id,
        gameName: game.name || game.nameCn,
        currentStatus: playStatus,
        onStatusChange: updatePlayStatus,
        disabled: statusMutation.isPending,
      },
      exePath: session.exePathDialog,
    },
  }
}
