import { api } from '@/lib/request-utils'

import type {
  GameRatingSyncAvailability,
  GameRatingSyncProvider,
  GameRatingSyncResult,
} from '@/types'

export async function getGameRatingSyncAvailability(gameId: number) {
  return (
    await api.request<GameRatingSyncAvailability[]>({
      method: 'GET',
      url: `/game/${gameId}/rating-sync`,
    })
  ).data
}

export async function syncGameRatingToPlatform(
  gameId: number,
  provider: GameRatingSyncProvider,
  rating: number,
) {
  return (
    await api.request<GameRatingSyncResult>({
      method: 'POST',
      url: `/game/${gameId}/rating-sync`,
      data: { provider, rating },
    })
  ).data
}
