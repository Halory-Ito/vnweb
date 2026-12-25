import Meting from '@meting/core'

import { readPlatformSettings } from './platform-settings'
import { METING_ID_PATTERN, metingMediaPath } from '@/features/ost/meting-types'
import { isMetingDownloadBitrate } from '@/lib/settings/meting-settings'

import type { MetingInput, MetingMediaType, MetingServer } from '@/features/ost/meting-types'
import type { UnifiedAlbumDetails } from '@/features/ost/types'

export type MetingSong = {
  id: string
  name: string
  artist: string
  album: string
  urlId: string
  lyricId?: string
  pictureId?: string
}

export function isHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

function readId(value: unknown): string | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return
  const id = String(value)
  return METING_ID_PATTERN.test(id) ? id : undefined
}

function mergeMetingNeteaseCookie(baseCookie: string | undefined, rawUserCookie: string): string {
  const trimmed = rawUserCookie.trim()
  if (!trimmed) return baseCookie ?? ''

  const normalizedUser =
    !trimmed.includes('=') && !trimmed.includes(';') ? `MUSIC_U=${trimmed}` : trimmed

  const entries = new Map<string, string>()
  const appendPairs = (cookieStr: string | undefined) => {
    if (!cookieStr) return
    for (const part of cookieStr.split(';')) {
      const segment = part.trim()
      if (!segment) continue
      const eqIndex = segment.indexOf('=')
      if (eqIndex <= 0) continue
      const key = segment.slice(0, eqIndex).trim()
      const value = segment.slice(eqIndex + 1).trim()
      if (key) {
        entries.set(key, value)
      }
    }
  }

  appendPairs(baseCookie)
  appendPairs(normalizedUser)

  return Array.from(entries.entries())
    .map(([key, value]) => `${key}=${value}`)
    .join('; ')
}

async function createMetingClient(server: MetingServer) {
  const { meting } = await readPlatformSettings()
  const sdk = new Meting(server).format(true)
  if (server === 'netease' && meting.neteaseCookie) {
    const baseCookie = (sdk as { header?: { Cookie?: string } }).header?.Cookie
    sdk.cookie(mergeMetingNeteaseCookie(baseCookie, meting.neteaseCookie))
  }
  return { sdk, settings: meting }
}

export async function requestMeting(input: MetingInput): Promise<MetingSong[]> {
  const { sdk } = await createMetingClient(input.server)
  const json =
    input.type === 'search'
      ? await sdk.search(input.id, { type: 1, limit: 30 })
      : await sdk[input.type](input.id)

  const results: unknown = JSON.parse(json)
  if (!Array.isArray(results)) throw new Error('Invalid Meting SDK response')

  return results.flatMap((song): MetingSong[] => {
    if (!song || typeof song !== 'object' || typeof song.name !== 'string') return []
    const id = readId(song.id)
    const urlId = readId(song.url_id)
    if (!id || !urlId) return []
    return [
      {
        id,
        name: song.name,
        artist: Array.isArray(song.artist)
          ? song.artist.filter((item: unknown) => typeof item === 'string').join(' / ')
          : typeof song.artist === 'string'
            ? song.artist
            : '',
        album: typeof song.album === 'string' ? song.album : '',
        urlId,
        lyricId: readId(song.lyric_id),
        pictureId: readId(song.pic_id),
      },
    ]
  })
}

function neteaseDiagnostics(sdk: Meting) {
  if (sdk.error) return { reason: sdk.error === 'TIMEOUT' ? 'timeout' : 'network-error' }
  if (!sdk.raw) return { reason: 'empty-response' }
  try {
    const response = JSON.parse(sdk.raw)
    const track = response?.data?.[0]
    return {
      reason: track ? 'no-valid-url' : 'missing-track',
      code: typeof response?.code === 'number' ? response.code : null,
      trackCode: typeof track?.code === 'number' ? track.code : null,
      fee: typeof track?.fee === 'number' ? track.fee : null,
      hasFreeTrial: Boolean(track?.freeTrialInfo),
    }
  } catch {
    return { reason: 'invalid-json' }
  }
}

export async function readMetingMedia(
  server: MetingServer,
  type: MetingMediaType,
  id: string,
  bitrate?: number,
) {
  const { sdk, settings } = await createMetingClient(server)
  if (type === 'lyric') {
    const data = JSON.parse(await sdk.lyric(id))
    return [data?.lyric, data?.tlyric]
      .filter((value) => typeof value === 'string' && value.trim())
      .join('\n')
  }

  const playBitrate =
    type === 'url' && isMetingDownloadBitrate(bitrate) ? bitrate : settings.bitrate
  const logFailure = (event: string) => {
    console.warn('[meting]', event, {
      server,
      type,
      id,
      httpStatus: sdk.info?.statusCode ?? null,
      bitrate: type === 'url' ? playBitrate : undefined,
      ...(server === 'netease' && type === 'url' ? neteaseDiagnostics(sdk) : {}),
    })
  }
  try {
    const json =
      type === 'pic' ? await sdk.pic(id, settings.coverSize) : await sdk.url(id, playBitrate)
    const data = JSON.parse(json)
    if (isHttpUrl(data?.url)) return data.url
    logFailure('No media URL')
    return ''
  } catch (error) {
    logFailure('Media request failed')
    throw error
  }
}

export async function readMetingMediaInfo(
  server: MetingServer,
  id: string,
  bitrate?: number,
): Promise<{ url: string; br?: number; size?: number } | null> {
  const { sdk, settings } = await createMetingClient(server)
  const playBitrate = isMetingDownloadBitrate(bitrate) ? bitrate : settings.bitrate
  try {
    const data = JSON.parse(await sdk.url(id, playBitrate)) as {
      url?: unknown
      br?: unknown
      size?: unknown
    }
    if (!isHttpUrl(data?.url)) return null
    return {
      url: data.url,
      br: typeof data.br === 'number' ? data.br : undefined,
      size: typeof data.size === 'number' ? data.size : undefined,
    }
  } catch {
    return null
  }
}

export async function metingDetails(
  input: MetingInput,
  songs: MetingSong[],
): Promise<UnifiedAlbumDetails> {
  const pictureId = songs.find((song) => song.pictureId)?.pictureId
  const cover = pictureId
    ? await readMetingMedia(input.server, 'pic', pictureId).catch(() => '')
    : ''
  const albumName = input.type === 'album' ? songs[0]?.album : ''
  return {
    source: 'meting-api',
    name:
      (input.type === 'song' ? songs[0]?.name : albumName) ||
      `Meting ${input.type === 'album' ? '专辑' : '歌单'} ${input.id}`,
    cover,
    songs: songs.map((song) => ({
      name: song.name,
      artist: song.artist,
      url: metingMediaPath(input.server, 'url', song.urlId),
      lyricsPath: song.lyricId ? metingMediaPath(input.server, 'lyric', song.lyricId) : '',
    })),
  }
}
