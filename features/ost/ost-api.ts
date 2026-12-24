import { getMetingMediaRef, metingMediaPath } from './meting-types'
import { api } from '@/lib/request-utils'

import type { MetingInput, MetingServer } from './meting-types'
import type { UnifiedAlbumDetails, UnifiedSearchResult } from './types'

export const NETEASE_PLAYBACK_PATH = '/api/ost/netease/playback'
export const NETEASE_LYRIC_PATH = '/api/ost/netease/lyric'

export function isInternalLyricApiPath(path: string): boolean {
  return (
    path.startsWith('/api/ost/songs?lyricId=') ||
    path.startsWith('/api/ost/meting?') ||
    path.startsWith(`${NETEASE_LYRIC_PATH}?`)
  )
}

export function isLocalAssetLyricPath(path: string): boolean {
  return path.startsWith('/assets/')
}

export function resolveSongLyricsPath(
  song:
    | {
        id?: number
        hasInlineLyrics?: boolean
        updatedAt?: string
        url?: string
        lyricsPath?: string
      }
    | null
    | undefined,
): string {
  if (song?.id && song.hasInlineLyrics)
    return '/api/ost/songs?lyricId=' + song.id + '&v=' + encodeURIComponent(song.updatedAt ?? '')
  const explicitPath = song?.lyricsPath?.trim()
  if (explicitPath) {
    return explicitPath
  }

  const url = song?.url?.trim() ?? ''
  if (url.startsWith(`${NETEASE_PLAYBACK_PATH}?`)) {
    const id = url.match(/[?&]id=(\d{1,30})(?:&|$)/)?.[1]
    if (id) {
      return `${NETEASE_LYRIC_PATH}?id=${id}`
    }
  }

  return ''
}

export async function resolveNeteasePlaybackApi(id: string) {
  const response = await api.request<{ data: { url: string } }>({
    method: 'GET',
    url: '/ost/netease/playback',
    params: { id },
  })
  return response.data.data.url
}

export async function getMetingDetails(params: MetingInput): Promise<UnifiedAlbumDetails> {
  const response = await api.request<{ data: UnifiedAlbumDetails }>({
    method: 'GET',
    url: '/ost/meting',
    params,
  })
  return response.data.data
}
export async function searchMeting(
  keyword: string,
  server: MetingServer = 'netease',
): Promise<UnifiedSearchResult[]> {
  const response = await api.request<{ data: UnifiedSearchResult[] }>({
    method: 'GET',
    url: '/ost/meting',
    params: { server, type: 'search', id: keyword },
  })
  return response.data.data
}

export type OstAlbumSearchPage = {
  items: UnifiedSearchResult[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

export async function searchOstAlbumsPage(
  keyword: string,
  params?: { page?: number; pageSize?: number; service?: 'enhanced' | 'meting' },
  signal?: AbortSignal,
): Promise<OstAlbumSearchPage> {
  const response = await api.request<{ data: OstAlbumSearchPage }>({
    method: 'GET',
    url: '/ost/albums',
    params: {
      keyword,
      service: params?.service,
      ...(params?.page !== undefined ? { page: params.page } : {}),
      ...(params?.pageSize !== undefined ? { pageSize: params.pageSize } : {}),
    },
    signal,
  })
  return response.data.data
}

export async function searchOstAlbums(
  keyword: string,
  service?: 'enhanced' | 'meting',
): Promise<UnifiedSearchResult[]> {
  const result = await searchOstAlbumsPage(keyword, { service })
  return result.items
}

export async function getOstAlbumDetails(id: string): Promise<UnifiedAlbumDetails> {
  const response = await api.request<{ data: UnifiedAlbumDetails }>({
    method: 'GET',
    url: `/ost/albums/${id}`,
  })
  return response.data.data
}

export type OstPlaylistSearchPage = OstAlbumSearchPage & {
  user: { id: string; nickname: string }
}

export async function listNeteaseSubscribedAlbumsPage(
  params?: {
    uid?: string
    page?: number
    pageSize?: number
    service?: 'enhanced' | 'meting'
  },
  signal?: AbortSignal,
): Promise<OstPlaylistSearchPage> {
  const response = await api.request<{ data: OstPlaylistSearchPage }>({
    method: 'GET',
    url: '/ost/albums/subscribed',
    params: {
      uid: params?.uid ?? '',
      service: params?.service,
      ...(params?.page !== undefined ? { page: params.page } : {}),
      ...(params?.pageSize !== undefined ? { pageSize: params.pageSize } : {}),
    },
    signal,
  })
  return response.data.data
}

export async function listNeteaseUserPlaylistsPage(
  params?: {
    uid?: string
    page?: number
    pageSize?: number
    service?: 'enhanced' | 'meting'
  },
  signal?: AbortSignal,
): Promise<OstPlaylistSearchPage> {
  const response = await api.request<{ data: OstPlaylistSearchPage }>({
    method: 'GET',
    url: '/ost/playlists',
    params: {
      uid: params?.uid ?? '',
      service: params?.service,
      ...(params?.page !== undefined ? { page: params.page } : {}),
      ...(params?.pageSize !== undefined ? { pageSize: params.pageSize } : {}),
    },
    signal,
  })
  return response.data.data
}

export async function getOstPlaylistDetails(id: string): Promise<UnifiedAlbumDetails> {
  const response = await api.request<{ data: UnifiedAlbumDetails }>({
    method: 'GET',
    url: `/ost/playlists/${id}`,
  })
  return response.data.data
}

export async function fetchLyricTextApi(url: string, signal?: AbortSignal): Promise<string> {
  const legacy = getMetingMediaRef(url, 'lyric') || getMetingMediaRef(url, 'lrc')
  const path = legacy ? metingMediaPath(legacy.server, 'lyric', legacy.id) : url
  const isApiPath = isInternalLyricApiPath(path)
  const isAssetPath = isLocalAssetLyricPath(path)
  const response = await api.request<string>({
    method: 'GET',
    baseURL: isAssetPath ? '' : undefined,
    url: isApiPath ? path.slice('/api'.length) : path,
    responseType: 'text',
    signal,
  })
  return typeof response.data === 'string' ? response.data : ''
}
