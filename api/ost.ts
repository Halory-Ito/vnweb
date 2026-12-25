import { resolveDownloadFileName } from '@/lib/download-file-name'
import { api } from '@/lib/request-utils'

import type {
  OstCreateAlbum,
  OstManageItem,
  OstSongCatalog,
  OstSongDownloadMeta,
  OstSongInput,
  OstSongItem,
  UploadedOstAudio,
} from '@/types/ost'

export type OstManageListPage = {
  items: OstManageItem[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

export const getOstManageList = async (params?: {
  keyword?: string
  gameId?: number
  page?: number
  pageSize?: number
}) => {
  const response = await api.get('/ost', {
    params: {
      keyword: params?.keyword ?? '',
      gameId: params?.gameId ?? undefined,
      ...(params?.page !== undefined ? { page: params.page } : {}),
      ...(params?.pageSize !== undefined ? { pageSize: params.pageSize } : {}),
    },
  })
  return (response.data as { data: { items: OstManageItem[] } & Partial<OstManageListPage> }).data
}

export const getOstManageListPage = async (
  params: {
    keyword?: string
    page: number
    pageSize: number
  },
  signal?: AbortSignal,
): Promise<OstManageListPage> => {
  const response = await api.request<{ data: OstManageListPage }>({
    method: 'GET',
    url: '/ost',
    signal,
    params: {
      keyword: params.keyword ?? '',
      page: params.page,
      pageSize: params.pageSize,
    },
  })
  return response.data.data
}

export const getOstById = async (id: number) => {
  const response = await api.get(`/ost/${id}`)
  return (response.data as { data: { item: OstManageItem } }).data
}

export const getOstSongs = async (ostId: number, signal?: AbortSignal) => {
  const response = await api.request({
    method: 'GET',
    url: '/ost/songs',
    signal,
    params: { ostId, compact: 1 },
  })
  return (response.data as { data: { items: OstSongItem[] } }).data
}

export type OstSongsByIdsAlbum = {
  name: string
  cover: string
  resource: string
}

export async function getOstSongsByIdsApi(ids: number[]): Promise<{
  items: OstSongItem[]
  albums: Record<number, OstSongsByIdsAlbum>
}> {
  const cleanIds = [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))]
  if (cleanIds.length === 0) {
    return { items: [], albums: {} }
  }
  const response = await api.request<{
    data: {
      items: OstSongItem[]
      albums: Record<number, OstSongsByIdsAlbum>
    }
  }>({
    method: 'GET',
    url: '/ost/songs',
    params: { ids: cleanIds.join(',') },
  })
  return response.data.data
}

export const createOstSong = async (payload: {
  gameId: number
  ostId: number
  name: string
  url: string
  mediaType?: string
  lyricsText?: string
  lyricsPath?: string
}) => {
  const response = await api.post('/ost/songs', payload)
  return (response.data as { data: { item: OstSongItem } }).data
}

export const updateOstSong = async (
  id: number,
  payload: {
    name: string
    url: string
    mediaType?: string
    lyricsText?: string
    lyricsPath?: string
  },
) => {
  const response = await api.put(`/ost/songs/${id}`, payload)
  return (response.data as { data: { item: OstSongItem } }).data
}

export const deleteOstSong = async (id: number) => {
  const response = await api.delete(`/ost/songs/${id}`)
  return response.data
}

export const createOstManageItem = async (payload: OstCreateAlbum & { gameId: number }) => {
  const response = await api.post('/ost', payload)
  return response.data as {
    data: {
      item: {
        id: number
        gameId: number
        name: string
        cover: string
        resource: string
        createdAt: string | null
        updatedAt: string | null
      }
    }
  }
}

export const createOstManageAlbums = (payload: { gameId: number; albums: OstCreateAlbum[] }) =>
  api.request({ method: 'post', url: '/ost', data: payload })

export const updateOstManageItem = async (
  id: number,
  payload: {
    gameId: number
    name: string
    cover: string
    resource?: string
  },
) => {
  const response = await api.patch(`/ost/${id}`, payload)
  return response.data as {
    data: {
      updated: boolean
      id: number
    }
  }
}

export const deleteOstManageItems = (ids: number[]) =>
  api.request({ method: 'delete', url: '/ost/batch', data: { ids } })

export const deleteOstManageItem = async (id: number) => {
  const response = await api.delete(`/ost/${id}`)
  return response.data as {
    data: {
      deleted: boolean
      id: number
    }
  }
}

export async function getOstSongCatalogApi(excludeOstId?: number): Promise<OstSongCatalog> {
  const response = await api.request<{ data: OstSongCatalog }>({
    method: 'GET',
    url: '/ost/songs',
    params: {
      scope: 'all',
      ...(excludeOstId && excludeOstId > 0 ? { excludeOstId } : {}),
    },
  })
  return response.data.data
}

export async function createOstSongsBatchApi(payload: {
  gameId: number
  ostId: number
  songs: OstSongInput[]
}): Promise<{ items: OstSongItem[] }> {
  const response = await api.request<{ data: { items: OstSongItem[] } }>({
    method: 'POST',
    url: '/ost/songs',
    data: payload,
  })
  return response.data.data
}

export async function uploadOstCoverApi(file: File): Promise<{ url: string }> {
  const formData = new FormData()
  formData.append('file', file)
  const response = await api.request<{ data: { url: string } }>({
    method: 'POST',
    url: '/ost/upload/cover',
    data: formData,
  })
  return response.data.data
}

export async function uploadOstAudioApi(file: File): Promise<UploadedOstAudio> {
  const formData = new FormData()
  formData.append('file', file)
  const response = await api.request<{ data: UploadedOstAudio }>({
    method: 'POST',
    url: '/ost/upload/audio',
    data: formData,
  })
  return response.data.data
}

export async function getOstSongDownloadMetaApi(
  id: number,
  signal?: AbortSignal,
): Promise<OstSongDownloadMeta> {
  const response = await api.request<{ data: OstSongDownloadMeta }>({
    method: 'GET',
    url: '/ost/songs/download',
    signal,
    params: { id, meta: 1 },
  })
  return response.data.data
}

export async function downloadOstSongApi(
  params: {
    id: number
    filename: string
    quality?: string
    bitrate?: number
  },
  signal?: AbortSignal,
): Promise<{ blob: Blob; fileName: string }> {
  const response = await api.request<Blob>({
    method: 'GET',
    url: '/ost/songs/download',
    signal,
    responseType: 'blob',
    params: {
      id: params.id,
      filename: params.filename,
      ...(params.quality ? { quality: params.quality } : {}),
      ...(params.bitrate !== undefined ? { bitrate: params.bitrate } : {}),
    },
  })
  const blob = response.data
  if (blob.type.includes('json')) {
    const payload = JSON.parse(await blob.text()) as { error?: string }
    throw new Error(payload.error || '下载歌曲失败')
  }
  const fallback = params.filename.includes('.') ? params.filename : `${params.filename}.mp3`
  return {
    blob,
    fileName: resolveDownloadFileName(response.headers as Record<string, unknown>, fallback),
  }
}
