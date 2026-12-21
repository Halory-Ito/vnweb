import { randomUUID } from 'node:crypto'

import { readMetingMedia } from './meting'
import { readPlatformSettings, resolveEnhancedApiBase } from './platform-settings'
import { isPlatformEnabledOnServer } from './platform-visibility'
import { api } from '@/lib/request-utils'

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

export async function getNeteasePlaybackUrl(id: string) {
  const service = await getNeteaseEnhancedService()
  if (service) {
    const standard = service.quality === 'standard'
    const endpoint = service.apiBase + (standard ? '/song/url' : '/song/url/v1')
    try {
      // The standard bitrate also works on services whose v1 endpoint is unavailable.
      const { data } = await api.request<{
        code?: number
        data?: Array<{ url?: string | null; freeTrialInfo?: unknown; fee?: number }>
      }>({
        method: 'GET',
        url: endpoint,
        params: {
          id,
          ...(standard ? { br: 128000 } : { level: service.quality }),
          requestId: randomUUID(),
        },
        headers: { Cookie: service.cookie },
        maxRedirects: 0,
        timeout: 20000,
      })
      const song = data.data?.[0]
      if (song?.url && !song.freeTrialInfo) {
        const { protocol } = new URL(song.url)
        if (protocol === 'https:' || protocol === 'http:') {
          return song.url
        }
      }
      console.warn('[netease-playback] Enhanced API returned no playable url', {
        id,
        endpoint,
        quality: service.quality,
        code: data.code,
        hasUrl: Boolean(song?.url),
        hasFreeTrial: Boolean(song?.freeTrialInfo),
        fee: song?.fee,
      })
    } catch (error) {
      const err = error as { message?: string; response?: { status?: number } }
      console.warn('[netease-playback] Enhanced API request failed', {
        id,
        endpoint,
        status: err.response?.status,
        message: err.message,
      })
      // Enhanced API 不可达或异常时自动降级回退到本地 Meting SDK
    }
  } else {
    console.warn('[netease-playback] Enhanced API unavailable or skipped', { id })
  }

  if (!(await isPlatformEnabledOnServer('meting', 'music-service'))) return null
  return (await readMetingMedia('netease', 'url', id)) || null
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
