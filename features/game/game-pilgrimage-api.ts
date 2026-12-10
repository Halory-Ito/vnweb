import { api } from '@/lib/request-utils'

import type { GamePilgrimageResult } from '@/types/game'

export async function getGamePilgrimage(gameId: number, bangumiId: number, signal?: AbortSignal) {
  const response = await api.request<{ data: GamePilgrimageResult }>({
    method: 'get',
    url: `/game/${gameId}/pilgrimage`,
    params: { bangumiId },
    signal,
  })
  return response.data.data
}
