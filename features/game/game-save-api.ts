import { api } from '@/lib/request-utils'

export type GameSaveSnapshot = {
  id: string
  createdAt: string
  legacy: boolean
}

export async function listGameSaveHistory(gameId: number) {
  const response = await api.request<{ data: { saveDir: string; snapshots: GameSaveSnapshot[] } }>({
    method: 'POST',
    url: '/game/' + gameId + '/save-history',
    data: { action: 'list' },
  })
  return response.data.data
}

export async function restoreGameSave(gameId: number, snapshotId: string) {
  await api.request({
    method: 'POST',
    url: '/game/' + gameId + '/save-history',
    data: { action: 'restore', snapshotId },
  })
}
