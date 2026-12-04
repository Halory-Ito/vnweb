import { api } from '@/lib/request-utils'

import type { GameSteamAchievements } from '@/types/game-achievement'

export async function getGameSteamAchievements(gameId: number, signal?: AbortSignal) {
  const response = await api.request<{ data: GameSteamAchievements | null }>({
    method: 'get',
    url: `/game/${gameId}/achievements`,
    signal,
  })
  return response.data.data
}
