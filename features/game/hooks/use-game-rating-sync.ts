import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { toast } from 'sonner'

import { getGameRatingSyncAvailability, syncGameRatingToPlatform } from '@/api'
import { GAME_STATUS_SYNC_LABELS } from '@/lib/settings/game-status-sync'

import type { GameRatingSyncProvider } from '@/types'

export function useGameRatingSyncAvailability(gameId: number) {
  return useQuery({
    queryKey: ['game-rating-sync-availability', gameId],
    queryFn: () => getGameRatingSyncAvailability(gameId),
    staleTime: 0,
  })
}

export function useGameRatingSync(gameId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ provider, rating }: { provider: GameRatingSyncProvider; rating: number }) =>
      syncGameRatingToPlatform(gameId, provider, rating),
    onSuccess: ({ provider, success, error }) => {
      const name = GAME_STATUS_SYNC_LABELS[provider]
      if (success) toast.success(`${name} 评分已同步`)
      else toast.error(`${name}：${error}`)
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ['game-rating-sync-availability', gameId] }),
    onError: (error, { provider }) => {
      const name = GAME_STATUS_SYNC_LABELS[provider]
      const detail = isAxiosError<{ error?: string }>(error)
        ? error.response?.data?.error
        : undefined
      toast.error(detail || `${name} 同步失败`)
    },
  })
}
