import { parseDanmaku } from './lib/danmaku'
import { api } from '@/lib/request-utils'

import type { PvSearchPlatform, PvVideoResult } from './types'
import type { AxiosProgressEvent } from 'axios'

export async function getPvDanmaku(url: string, signal: AbortSignal) {
  const response = await api.request<string>({
    method: 'POST',
    url: '/pv/danmaku',
    data: { url },
    signal,
    responseType: 'text',
    timeout: 95000,
  })
  return parseDanmaku(response.data || '')
}

export async function getPvDash(url: string, signal: AbortSignal) {
  const response = await api.request<{
    manifest: string | null
    publication: Awaited<ReturnType<typeof getPvPublication>>
  }>({
    method: 'POST',
    url: '/pv/dash',
    data: { url },
    signal,
  })
  return response.data
}

export async function getPvPublication(url: string, signal: AbortSignal) {
  return (
    await api.request<{
      publishedAt: string
      uploader: string
      heights: number[]
      thumbnail: string
    }>({
      method: 'POST',
      url: '/settings/platform/video-tools',
      data: { action: 'probe', summary: true, url },
      signal,
    })
  ).data
}

export async function getPvDownloadCover(src: string, signal: AbortSignal) {
  const response = await api.request<Blob>({
    method: 'GET',
    url: src,
    baseURL: '',
    responseType: 'blob',
    signal,
    timeout: 15000,
  })
  if (!/^image\/(jpeg|png|webp|avif|gif)$/i.test(response.data.type))
    throw new Error('封面格式不支持')
  return response.data
}

export async function getOnlinePv(url: string, signal: AbortSignal, height = 0) {
  const response = await api.request<Blob>({
    method: 'POST',
    url: '/pv/play',
    data: { url, height },
    responseType: 'blob',
    signal,
    timeout: 200000,
  })
  return response.data
}

export async function searchPvVideos(
  platform: PvSearchPlatform,
  keyword: string,
  page: number,
  signal: AbortSignal,
) {
  const response = await api.request<{ items: PvVideoResult[]; nextPage: number | null }>({
    method: 'POST',
    url: '/pv/search',
    data: { platform, keyword, page },
    signal,
  })
  return response.data
}

export async function uploadPvCover(file: File) {
  const data = new FormData()
  data.append('file', file)
  return (await api.request<{ url: string }>({ method: 'POST', url: '/pv/upload/cover', data }))
    .data.url
}

export async function uploadPvVideo(
  file: File,
  gameId: string,
  onUploadProgress: (event: AxiosProgressEvent) => void,
) {
  const data = new FormData()
  data.append('file', file)
  data.append('gameId', gameId)

  const response = await api.request<{ data: { url: string } }>({
    method: 'POST',
    url: '/pv/upload',
    data,
    onUploadProgress,
  })
  return response.data.data.url
}
