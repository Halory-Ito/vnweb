import { api } from '@/lib/request-utils'

import type { GameImageSource, GameImageType } from '@/lib/game-image-sources'
import type { LayoutLibraryGroup } from '@/lib/settings/layout-settings'
import type { MetadataProvider } from '@/lib/settings/platform-visibility'
import type {
  GameCardListItem,
  GameCardListPage,
  GameDetail,
  GameFilterState,
  GameLibrarySortField,
  GameLibrarySortOrder,
  GameResolveItem,
  GameRuntime,
  GameImageSearchPage,
  GameImageFilters,
  GameImageSearchResult,
  GameSidebarProps,
  GameTimerRecordItem,
  GameTrackingMode,
} from '@/types/game'
import type { LunaTranslatorLaunchResult } from '@/types/luna-translator'
import type { GameMagpieConfig, MagpieLaunchResult, MagpieSyncSummary } from '@/types/magpie'

export const getGameFilterOptions = async () => {
  const response = await api.get('/game/filter-options')
  return (
    response.data as {
      data: {
        releaseDates: string[]
        developers: string[]
        publishers: string[]
        categories: string[]
        platforms: string[]
        tags: string[]
        originalPainters: string[]
        scripts: string[]
        musics: string[]
        engines: string[]
        plannings: string[]
      }
    }
  ).data
}

export const getGameById = async (id: string) => {
  const response = await api.get(`/game/${id}`)
  return (response.data as { data: GameDetail }).data
}

/** 按游戏名称（中文名/原名/别名）或 vndb_id 在本地游戏库中匹配游戏 */
export const resolveGameIdApi = async (keyword: string, params?: { includeNsfw?: boolean }) => {
  const response = await api.get<{ data: { items: GameResolveItem[] } }>('/game/resolve', {
    params: {
      keyword,
      includeNsfw: params?.includeNsfw ?? true,
    },
  })
  return response.data.data.items
}

export const getGameRuntimeById = async (id: number) => {
  const response = await api.get(`/game/${id}/runtime`)
  return (response.data as { data: GameRuntime }).data
}

export const launchGameById = async (id: number, exePath?: string, captureWindow = false) => {
  const response = await api.post(`/game/${id}/launch`, {
    exePath,
    captureWindow,
  })
  return response.data as {
    data: {
      captureKey?: string
      exePath: string
      iconPath: string
      magpie?: MagpieLaunchResult
      lunaTranslator?: LunaTranslatorLaunchResult
      toolWarnings?: string[]
    }
  }
}

export const stopGameById = async (id: number) => {
  const response = await api.post(`/game/${id}/stop`)
  return response.data as {
    data: {
      stopped: boolean
    }
  }
}

export const updateGamePlayStatusById = async (id: number, status: number) => {
  const response = await api.patch(`/game/${id}`, {
    status,
  })
  return response.data as {
    data: {
      status: number
    }
  }
}

export const getGameTimerRecordsById = async (id: number) => {
  const response = await api.get(`/game/${id}/records`)
  return (
    response.data as {
      data: {
        records: GameTimerRecordItem[]
        totalPlayTime: number
      }
    }
  ).data
}

export const updateGameTimerRecordsById = async (
  id: number,
  payload: {
    records: Array<{
      id?: string
      startAt: string
      endAt: string
    }>
  },
) => {
  const response = await api.put(`/game/${id}/records`, payload)
  return (
    response.data as {
      data: {
        updated: boolean
        totalPlayTime: number
      }
    }
  ).data
}

export const updateGameRatingById = async (id: number, rating: number) => {
  const response = await api.patch(`/game/${id}`, {
    rating,
  })
  return response.data as {
    data: {
      rating: number
    }
  }
}

export const deleteGameById = async (id: number) => {
  const response = await api.delete(`/game/${id}`)
  return response.data as {
    data: {
      deleted: boolean
      id: number
    }
  }
}

export const browseLocalFileByGameId = async (id: number, mode: 'game' | 'save' = 'game') => {
  const response = await api.post(`/game/${id}/browse-local`, { mode })
  return response.data as {
    data: {
      opened: boolean
      path: string
    }
  }
}

export const updateGameSettingsById = async (
  id: number,
  payload: Partial<{
    exePath: string
    saveDir: string
    trackingMode: GameTrackingMode
    trackingTarget: string
    magpieConfig: GameMagpieConfig
    cover: string
    bg: string
    icon: string
    logo: string
  }>,
) => {
  const response = await api.patch(`/game/${id}`, payload)
  return response.data as {
    data: {
      updated: boolean
      magpieSync?: MagpieSyncSummary
    }
  }
}

export const localizeGameImageById = async (
  id: number,
  payload: {
    imageType: 'cover' | 'bg' | 'icon' | 'logo'
    sourceUrl: string
    fallbackUrl?: string
  },
) => {
  const response = await api.request({
    method: 'POST',
    url: `/game/${id}/image-localize`,
    data: payload,
  })
  return response.data as {
    data: {
      path: string
      usedFallback: boolean
    }
  }
}

export const updateGameInfoById = async (
  id: number,
  payload: Partial<{
    date: string
    cover: string
    bg: string
    icon: string
    logo: string
    summary: string
    name: string
    nameCn: string
    tags: string[]
    nsfw: boolean
    ailases: string[]
    platforms: string[]
    gameType: string
    gameEngine: string
    music: string
    script: string
    graphic: string
    originalPainter: string
    animationProduction: string
    developer: string
    publisher: string
    programmer: string
    externalSourceIds: string
  }>,
) => {
  const response = await api.patch(`/game/${id}`, payload)
  return response.data as {
    data: {
      updated: boolean
      magpieSync?: MagpieSyncSummary
    }
  }
}

export const searchGameImages = async (
  payload: {
    source: GameImageSource
    keyword: string
    imageType: GameImageType
    includeNsfw?: boolean
    pagination?: GameImageSearchPage
    filters?: GameImageFilters
  },
  signal?: AbortSignal,
) => {
  const response = await api.request<{ data: GameImageSearchResult }>({
    method: 'POST',
    url: '/game/image-search',
    signal,
    data: payload,
  })
  return response.data
}

export async function getGameOptionsApi(signal?: AbortSignal) {
  const res = await api.request<{ data: Pick<GameCardListItem, 'id' | 'title' | 'cover'>[] }>({
    method: 'GET',
    url: '/game/list',
    params: { view: 'options' },
    signal,
  })
  return res.data.data
}

export const getGameCardList = async (payload?: { includeNsfw?: boolean }) => {
  const includeNsfw = payload?.includeNsfw ?? true
  const response = await api.get('/game/list', {
    params: {
      includeNsfw,
    },
  })
  return (response.data as { data: GameCardListItem[] }).data
}

export async function getGameCardPage(
  payload: {
    includeNsfw?: boolean
    page?: number
    pageSize?: number
    keyword?: string
    groupBy?: LayoutLibraryGroup
    folderKey?: string
    status?: string
    developer?: string
    sort?: GameLibrarySortField
    order?: GameLibrarySortOrder
  },
  signal?: AbortSignal,
): Promise<GameCardListPage> {
  const params: Record<string, string | number | boolean> = {
    includeNsfw: payload.includeNsfw ?? true,
    page: payload.page ?? 1,
    pageSize: payload.pageSize ?? 36,
  }
  if (payload.keyword) params.keyword = payload.keyword
  if (payload.folderKey !== undefined) {
    if (payload.groupBy) params.groupBy = payload.groupBy
    params.folderKey = payload.folderKey
  }
  if (payload.status) params.status = payload.status
  if (payload.developer) params.developer = payload.developer
  if (payload.sort) params.sort = payload.sort
  if (payload.order) params.order = payload.order

  const response = await api.request<{ data: GameCardListPage }>({
    method: 'GET',
    url: '/game/list',
    params,
    signal,
  })
  return response.data.data
}

export const batchUpdateGameMetadata = async (payload: {
  gameIds: number[]
  provider: MetadataProvider
  query?: string
  fields: Array<
    | 'date'
    | 'cover'
    | 'icon'
    | 'logo'
    | 'bg'
    | 'summary'
    | 'name'
    | 'nameCn'
    | 'tags'
    | 'nsfw'
    | 'ailases'
    | 'platforms'
    | 'gameType'
    | 'gameEngine'
    | 'music'
    | 'script'
    | 'graphic'
    | 'originalPainter'
    | 'animationProduction'
    | 'developer'
    | 'publisher'
    | 'programmer'
  >
  strategy: 'replace' | 'merge' | 'append'
}) => {
  const response = await api.post('/game/metadata-batch', payload)
  return response.data as {
    data: {
      updatedCount: number
      skippedCount: number
      failedCount: number
    }
  }
}

export const getGameSidebarData = async (payload: {
  search: string
  signal?: AbortSignal
  filter?: GameFilterState
  group?: LayoutLibraryGroup
  includeNsfw?: boolean
}) => {
  const params = new URLSearchParams()
  const includeNsfw = payload.includeNsfw ?? true
  params.set('search', payload.search)
  if (payload.group) params.set('group', payload.group)
  params.set('includeNsfw', String(includeNsfw))
  for (const [key, value] of Object.entries(payload.filter ?? {})) {
    if (value) params.set(key, value)
  }
  const response = await api.get(`/game/sidebar?${params.toString()}`, { signal: payload.signal })
  return (
    response.data as {
      data: {
        mode: 'search' | 'default'
        items: GameSidebarProps[]
      }
    }
  ).data
}

export const batchMarkNsfw = async (gameIds: string[], nsfw: boolean) => {
  const response = await api.post('/game/batch-nsfw', {
    gameIds,
    nsfw,
  })
  return response.data as {
    data: {
      success: boolean
      updatedCount: number
    }
  }
}

export const mergeGames = async (sourceIds: string[], targetId: string) => {
  const response = await api.post('/game/merge', {
    sourceIds,
    targetId,
  })
  return response.data as {
    data: {
      success: boolean
      mergedCount: number
      targetId: number
    }
  }
}
