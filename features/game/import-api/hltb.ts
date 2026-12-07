import { api } from '@/lib/request-utils'

import type { GameSearchResult } from './types'

export const searchHltbGamesApi = async (
  keyword: string,
  offset: number = 0,
  limit: number = 10,
) => {
  const res = await api.request<GameSearchResult>({
    method: 'POST',
    url: '/db/hltb',
    params: { offset, limit },
    data: { keyword },
  })
  return {
    total: res.data?.total ?? 0,
    items: res.data?.items ?? [],
  } satisfies GameSearchResult
}
