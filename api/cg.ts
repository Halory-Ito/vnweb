import { api } from '@/lib/request-utils'

import type { CgFoldersResponse, CgFoldersSort, CgLocalizeResult, CgRecord } from '@/types/cg'

export async function getCgFoldersApi(params: {
  page?: number
  pageSize?: number
  signal?: AbortSignal
  includeNsfw: boolean
  keyword?: string
  sort?: CgFoldersSort
}): Promise<CgFoldersResponse> {
  const res = await api.request<{ data: CgFoldersResponse }>({
    method: 'GET',
    url: '/cg/folders',
    signal: params.signal,
    params: { ...params, signal: undefined },
  })
  return res.data.data
}

export async function getGameCgsApi(gameId: number): Promise<CgRecord[]> {
  const res = await api.request<{ data: { items: CgRecord[] } }>({
    method: 'GET',
    url: '/cg',
    params: { gameId },
  })
  return res.data.data.items
}

export async function clearGameCgsApi(gameId: number): Promise<{ deletedCount: number }> {
  const res = await api.request<{ data: { deletedCount: number } }>({
    method: 'DELETE',
    url: '/cg',
    data: { gameId, clearAll: true },
  })
  return res.data.data
}

export async function localizeGameCgsApi(gameId: number): Promise<CgLocalizeResult> {
  const res = await api.request<{ data: CgLocalizeResult }>({
    method: 'POST',
    url: '/cg/localize',
    data: { gameId },
  })
  return res.data.data
}
