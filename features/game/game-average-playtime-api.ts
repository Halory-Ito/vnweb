import { api } from '@/lib/request-utils'

import type { GameAveragePlaytimeResult } from '@/types/game'

export async function getGameAveragePlaytime(gameId: number, signal?: AbortSignal) {
  const response = await api.request<{ data: GameAveragePlaytimeResult }>({
    method: 'get',
    url: `/game/${gameId}/average-playtime`,
    signal,
  })
  return response.data.data
}
