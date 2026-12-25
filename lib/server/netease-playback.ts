import { randomUUID } from 'node:crypto'

import { readMetingMedia } from './meting'
import { readPlatformSettings, resolveEnhancedApiBase } from './platform-settings'
import { isPlatformEnabledOnServer } from './platform-visibility'
import { api } from '@/lib/request-utils'
import { isEnhancedQuality, type EnhancedQuality } from '@/lib/settings/enhanced-quality'
import { isMetingDownloadBitrate } from '@/lib/settings/meting-settings'

export type NeteasePlaybackOverride = {
  quality?: EnhancedQuality
  bitrate?: number
}

const ENHANCED_DOWN_MS = 60_000
const ENHANCED_UP_MS = 30_000
let enhancedDownUntil = 0
let enhancedUpUntil = 0

function isEnhancedPlaybackDown() {
  return Date.now() < enhancedDownUntil
}

function markEnhancedPlaybackDown() {
  enhancedDownUntil = Date.now() + ENHANCED_DOWN_MS
  enhancedUpUntil = 0
}

function markEnhancedPlaybackUp() {
  enhancedDownUntil = 0
  enhancedUpUntil = Date.now() + ENHANCED_UP_MS
}

function neteaseOuterUrl(id: string) {
  return `https://music.163.com/song/media/outer/url?id=${id}.mp3`
}

async function readMetingPlaybackUrl(id: string, bitrate?: number) {
  if (!(await isPlatformEnabledOnServer('meting', 'music-service'))) return null
  try {
    return (await readMetingMedia('netease', 'url', id, bitrate)) || null
  } catch (error) {
    console.warn('[netease-playback] Meting fallback failed', {
      id,
      message: error instanceof Error ? error.message : String(error),
    })
    return null
  }
}

export async function getNeteaseEnhancedService() {
  const enabled = await isPlatformEnabledOnServer('enhanced', 'music-service')
  if (!enabled) return null
  const { enhanced } = await readPlatformSettings()
  const apiBase = resolveEnhancedApiBase(enhanced)
  if (new URL(apiBase).hostname === 'music.163.com') return null
  return {
    apiBase,
    cookie: enhanced.musicU ? 'MUSIC_U=' + enhanced.musicU : undefined,
    quality: enhanced.quality,
  }
}

export async function isNeteaseEnhancedPlaybackReachable(id = '1') {
  const service = await getNeteaseEnhancedService()
  if (!service) return false
  if (isEnhancedPlaybackDown()) return false
  if (Date.now() < enhancedUpUntil) return true

  try {
    await api.request({
      method: 'GET',
      url: service.apiBase + '/song/url',
      params: { id, br: 128000, requestId: randomUUID() },
      headers: { Cookie: service.cookie },
      maxRedirects: 0,
      timeout: 5000,
    })
    markEnhancedPlaybackUp()
    return true
  } catch {
    markEnhancedPlaybackDown()
    return false
  }
}

type EnhancedSongPayload = {
  url?: string | null
  freeTrialInfo?: unknown
  fee?: number
  level?: string | null
  br?: number
  size?: number
  type?: string | null
}

type EnhancedSongResponse = {
  code?: number
  data?: EnhancedSongPayload[] | EnhancedSongPayload | null
}

function readEnhancedSong(data: EnhancedSongResponse): EnhancedSongPayload | undefined {
  if (Array.isArray(data.data)) return data.data[0]
  if (data.data && typeof data.data === 'object') return data.data
  return undefined
}

function readPlayableUrl(song: EnhancedSongPayload | undefined) {
  if (!song?.url || song.freeTrialInfo) return null
  try {
    const { protocol } = new URL(song.url)
    return protocol === 'https:' || protocol === 'http:' ? song.url : null
  } catch {
    return null
  }
}

function bitrateForQuality(quality: EnhancedQuality) {
  if (quality === 'standard') return 128000
  if (quality === 'exhigh') return 320000
  return 999000
}

async function requestEnhancedSongUrl(
  service: NonNullable<Awaited<ReturnType<typeof getNeteaseEnhancedService>>>,
  path: string,
  params: Record<string, string | number>,
) {
  const { data } = await api.request<EnhancedSongResponse>({
    method: 'GET',
    url: service.apiBase + path,
    params: { ...params, requestId: randomUUID() },
    headers: { Cookie: service.cookie },
    maxRedirects: 0,
    timeout: 20000,
  })
  return { data, song: readEnhancedSong(data), url: readPlayableUrl(readEnhancedSong(data)) }
}

async function resolveEnhancedQualitySong(
  service: NonNullable<Awaited<ReturnType<typeof getNeteaseEnhancedService>>>,
  id: string,
  quality: EnhancedQuality,
) {
  const attempts: Array<{ path: string; params: Record<string, string | number> }> =
    quality === 'standard'
      ? [{ path: '/song/url', params: { id, br: 128000 } }]
      : [
          { path: '/song/download/url/v1', params: { id, level: quality } },
          { path: '/song/url/v1', params: { id, level: quality } },
        ]

  for (const attempt of attempts) {
    try {
      const result = await requestEnhancedSongUrl(service, attempt.path, attempt.params)
      if (result.url) return result.song ?? null
    } catch (error) {
      const status = (error as { response?: { status?: number } }).response?.status
      if (!status || status >= 500) markEnhancedPlaybackDown()
      if (isEnhancedPlaybackDown()) return null
    }
  }
  return null
}

export async function probeNeteaseDownloadQualities(id: string) {
  const service = await getNeteaseEnhancedService()
  if (!service || isEnhancedPlaybackDown()) return []

  const probed = await Promise.all(
    (
      [
        'standard',
        'exhigh',
        'lossless',
        'hires',
        'jyeffect',
        'vivid',
        'jymaster',
        'sky',
      ] as const satisfies readonly EnhancedQuality[]
    ).map(async (quality) => ({
      quality,
      song: await resolveEnhancedQualitySong(service, id, quality),
    })),
  )

  return probed.flatMap(({ quality, song }) => {
    if (!song?.url || song.freeTrialInfo) return []
    if (song.level && song.level !== quality) return []
    return [quality]
  })
}

export async function getNeteasePlaybackUrl(id: string, override?: NeteasePlaybackOverride) {
  const service = await getNeteaseEnhancedService()
  if (service && !isEnhancedPlaybackDown()) {
    const quality = isEnhancedQuality(override?.quality) ? override.quality : service.quality
    const attempts: Array<{ path: string; params: Record<string, string | number> }> =
      quality === 'standard'
        ? [{ path: '/song/url', params: { id, br: 128000 } }]
        : [
            { path: '/song/download/url/v1', params: { id, level: quality } },
            { path: '/song/url/v1', params: { id, level: quality } },
            { path: '/song/url', params: { id, br: bitrateForQuality(quality) } },
          ]

    for (const attempt of attempts) {
      try {
        const result = await requestEnhancedSongUrl(service, attempt.path, attempt.params)
        markEnhancedPlaybackUp()
        if (result.url) return result.url
        console.warn('[netease-playback] Enhanced API returned no playable url', {
          id,
          endpoint: service.apiBase + attempt.path,
          quality,
          code: result.data.code,
          hasUrl: Boolean(result.song?.url),
          hasFreeTrial: Boolean(result.song?.freeTrialInfo),
          fee: result.song?.fee,
        })
      } catch (error) {
        const err = error as { message?: string; response?: { status?: number } }
        if (!err.response?.status || err.response.status >= 500) markEnhancedPlaybackDown()
        console.warn('[netease-playback] Enhanced API request failed', {
          id,
          endpoint: service.apiBase + attempt.path,
          quality,
          status: err.response?.status,
          message: err.message,
        })
        if (isEnhancedPlaybackDown()) break
      }
    }
  }

  const requestedBitrate = override?.bitrate
  const bitrate = isMetingDownloadBitrate(requestedBitrate) ? requestedBitrate : undefined
  return (await readMetingPlaybackUrl(id, bitrate)) || neteaseOuterUrl(id)
}

type NeteaseLyricResponse = {
  code?: number
  nolyric?: boolean
  uncollected?: boolean
  lrc?: { lyric?: string }
  tlyric?: { lyric?: string }
  romalrc?: { lyric?: string }
}

function formatNeteaseLyric(data: NeteaseLyricResponse): string {
  return [data.lrc?.lyric, data.romalrc?.lyric, data.tlyric?.lyric]
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
    .join('\n')
}

async function requestNeteaseLyric(
  url: string,
  params: Record<string, string | number>,
  headers?: Record<string, string>,
): Promise<string> {
  const { data } = await api.request<NeteaseLyricResponse>({
    method: 'GET',
    url,
    params,
    headers,
    timeout: 20000,
  })
  if (!data || data.code !== 200) {
    throw new Error('网易云歌词接口返回异常')
  }
  return formatNeteaseLyric(data)
}

export async function getNeteaseLyric(id: string): Promise<string> {
  const service = await getNeteaseEnhancedService()
  if (service) {
    try {
      return await requestNeteaseLyric(
        `${service.apiBase}/lyric`,
        { id },
        service.cookie ? { Cookie: service.cookie } : undefined,
      )
    } catch {
      // Enhanced API 获取歌词失败时，回退到网易云公开接口和 Meting
    }
  }

  const meting = await isPlatformEnabledOnServer('meting', 'music-service')
  if (!meting && !(await isPlatformEnabledOnServer('enhanced', 'music-service'))) return ''
  try {
    return await requestNeteaseLyric(
      'https://music.163.com/api/song/lyric',
      { id, lv: -1, tv: -1, rv: -1 },
      { Referer: 'https://music.163.com/', Accept: 'application/json' },
    )
  } catch {
    return meting ? readMetingMedia('netease', 'lyric', id) : ''
  }
}
