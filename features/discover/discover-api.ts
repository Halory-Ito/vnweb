import { api } from '@/lib/request-utils'

import type { DiscoverQueryParams, DiscoverResponse, DiscoverTagOption } from './types'

export type DiscoverSettings = {
  noImageMode: boolean
}

export async function getDiscoverGamesApi(
  params: DiscoverQueryParams,
  signal?: AbortSignal,
): Promise<DiscoverResponse> {
  const { filters } = params
  const tagIds = filters.tags.map((item) => item.id).filter(Boolean)

  const response = await api.request<{ data: DiscoverResponse }>({
    method: 'GET',
    url: '/discover',
    signal,
    params: {
      provider: params.provider,
      sort: params.sort,
      keyword: params.keyword || undefined,
      includeNsfw: params.includeNsfw ? 'true' : 'false',
      page: params.page,
      pageSize: params.pageSize ?? 12,
      tags: tagIds.length > 0 ? tagIds.join(',') : undefined,
      metaTags: filters.metaTags.length > 0 ? filters.metaTags.join(',') : undefined,
      lang: filters.lang || undefined,
      olang: filters.olang || undefined,
      platform: filters.platform || undefined,
      length: filters.length || undefined,
      devstatus: filters.devstatus || undefined,
      dateFrom: filters.dateFrom || undefined,
      dateTo: filters.dateTo || undefined,
      minRating: filters.minRating || undefined,
      maxRating: filters.maxRating || undefined,
      minVotes: filters.minVotes || undefined,
      minRank: filters.minRank || undefined,
      maxRank: filters.maxRank || undefined,
      specials: filters.specials ? 'true' : undefined,
      freeOnly: filters.freeOnly ? 'true' : undefined,
    },
  })
  return response.data.data
}

export async function searchVndbTagsApi(keyword: string): Promise<DiscoverTagOption[]> {
  const response = await api.request<{ data: { items: DiscoverTagOption[] } }>({
    method: 'GET',
    url: '/discover/vndb-tags',
    params: { q: keyword },
  })
  return response.data.data.items
}

export async function bindDiscoverGameApi(data: {
  gameId: number
  provider: DiscoverQueryParams['provider']
  externalId: string
}): Promise<{ gameId: number }> {
  const response = await api.request<{ data: { gameId: number } }>({
    method: 'POST',
    url: '/discover/bind',
    data,
  })
  return response.data.data
}

export async function getDiscoverSettingsApi(): Promise<DiscoverSettings> {
  const response = await api.request<{ data: DiscoverSettings }>({
    method: 'GET',
    url: '/settings/discover',
  })
  return response.data.data
}

export async function updateDiscoverSettingsApi(data: DiscoverSettings): Promise<DiscoverSettings> {
  const response = await api.request<{ data: DiscoverSettings }>({
    method: 'POST',
    url: '/settings/discover',
    data,
  })
  return response.data.data
}
