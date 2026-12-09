import { api } from '@/lib/request-utils'

import type {
  GameScreenshotsResponse,
  UpdateGameScreenshotSettingsPayload,
} from '@/types/game-screenshot'

export async function getGameScreenshots(gameId: number, signal?: AbortSignal) {
  const response = await api.request<{ data: GameScreenshotsResponse }>({
    method: 'get',
    url: `/game/${gameId}/screenshots`,
    signal,
  })
  return response.data.data
}

export async function updateGameScreenshotSettings(
  gameId: number,
  payload: UpdateGameScreenshotSettingsPayload,
) {
  const response = await api.request<{ data: GameScreenshotsResponse }>({
    method: 'put',
    url: `/game/${gameId}/screenshots`,
    data: payload,
  })
  return response.data.data
}
