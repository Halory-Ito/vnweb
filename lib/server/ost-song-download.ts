import { readMetingMedia, readMetingMediaInfo } from './meting'
import {
  getNeteaseEnhancedService,
  getNeteasePlaybackUrl,
  isNeteaseEnhancedPlaybackReachable,
  probeNeteaseDownloadQualities,
} from './netease-playback'
import { detectOstAudioFormat, embedOstAudioTags } from './ost-audio-tags'
import { loadOstSongDownloadAudio } from './ost-song-download-load'
import { collectOstSongDownloadTags, type OstSongDownloadTagSource } from './ost-song-download-tags'
import { classifyOstSongSource } from './ost-song-source'
import { readPlatformSettings } from './platform-settings'
import { isPlatformEnabledOnServer } from './platform-visibility'
import {
  ENHANCED_DOWNLOAD_OPTIONS,
  ORIGINAL_DOWNLOAD_OPTIONS,
  extensionFromAudioHint,
  metingBitrateFromEnhanced,
  metingDownloadLabel,
  sanitizeOstDownloadName,
  type OstSongDownloadMeta,
} from '@/lib/ost-song-download'
import { readNeteaseSongId } from '@/lib/ost-source-ref'
import { isEnhancedQuality } from '@/lib/settings/enhanced-quality'
import { isMetingDownloadBitrate, METING_DOWNLOAD_BITRATES } from '@/lib/settings/meting-settings'

import type { OstSongDownloadSource } from './ost-song-source'
import type { MetingServer } from '@/features/ost/meting-types'

function pickDownloadDefault(options: Array<{ value: string }>, preferred: string) {
  return options.some((option) => option.value === preferred)
    ? preferred
    : (options.at(-1)?.value ?? preferred)
}

function neteaseDownloadId(source: OstSongDownloadSource | null, songUrl: string) {
  if (source?.kind === 'netease') return source.id
  return readNeteaseSongId({ url: songUrl })
}

function metingQualityMatches(requested: number, actual?: number) {
  if (typeof actual !== 'number' || actual <= 0) return requested < 999
  if (requested >= 999) return actual >= 740
  return Math.abs(actual - requested) <= 16
}

async function probeMetingDownloadOptions(server: MetingServer, id: string) {
  const probed = await Promise.all(
    METING_DOWNLOAD_BITRATES.map(async (bitrate) => ({
      bitrate,
      info: await readMetingMediaInfo(server, id, bitrate),
    })),
  )
  const seen = new Set<string>()
  return probed.flatMap(({ bitrate, info }) => {
    if (!info || !metingQualityMatches(bitrate, info.br)) return []
    const key = String(info.size || info.url)
    if (seen.has(key)) return []
    seen.add(key)
    return [{ value: String(bitrate), label: metingDownloadLabel(info.br ?? bitrate) }]
  })
}

async function probeEnhancedDownloadMeta(id: string, name: string) {
  const enhanced = await getNeteaseEnhancedService()
  if (!enhanced || !(await isNeteaseEnhancedPlaybackReachable(id))) return null
  const available = await probeNeteaseDownloadQualities(id)
  const options = ENHANCED_DOWNLOAD_OPTIONS.filter((option) =>
    available.includes(option.value as (typeof available)[number]),
  )
  if (options.length === 0) return null
  return {
    name,
    kind: 'enhanced' as const,
    defaultValue: pickDownloadDefault(options, enhanced.quality),
    options,
  }
}

const AUDIO_MIME: Record<string, string> = {
  mp3: 'audio/mpeg',
  flac: 'audio/flac',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  opus: 'audio/opus',
}

export async function getOstSongDownloadMeta(song: {
  name: string
  url: string
}): Promise<OstSongDownloadMeta> {
  const source = classifyOstSongSource(song.url)
  const neteaseId = neteaseDownloadId(source, song.url)
  if (neteaseId) {
    const enhanced = await probeEnhancedDownloadMeta(neteaseId, song.name)
    if (enhanced) return enhanced
  }

  if (source?.kind === 'netease' || source?.kind === 'meting') {
    if (await isPlatformEnabledOnServer('meting', 'music-service')) {
      const { meting } = await readPlatformSettings()
      const options =
        source.kind === 'meting'
          ? await probeMetingDownloadOptions(source.server, source.id)
          : await probeMetingDownloadOptions('netease', source.id)
      if (options.length > 0) {
        return {
          name: song.name,
          kind: 'meting',
          defaultValue: pickDownloadDefault(options, String(meting.bitrate)),
          options,
        }
      }
    }
  }

  return {
    name: song.name,
    kind: 'original',
    defaultValue: 'original',
    options: ORIGINAL_DOWNLOAD_OPTIONS,
  }
}

export async function resolveOstSongDownloadUrl(
  songUrl: string,
  quality?: string,
  bitrate?: number,
): Promise<string | null> {
  const source = classifyOstSongSource(songUrl)
  if (!source) return null
  if (source.kind === 'local') return source.filePath
  if (source.kind === 'remote') return source.url

  const neteaseId = neteaseDownloadId(source, songUrl)
  if (neteaseId) {
    const enhancedQuality = isEnhancedQuality(quality) ? quality : undefined
    const fallbackBitrate = isMetingDownloadBitrate(bitrate)
      ? bitrate
      : enhancedQuality
        ? metingBitrateFromEnhanced(enhancedQuality)
        : undefined
    return getNeteasePlaybackUrl(neteaseId, {
      quality: enhancedQuality,
      bitrate: fallbackBitrate,
    })
  }

  if (source.kind !== 'meting') return null
  if (!(await isPlatformEnabledOnServer('meting', 'music-service'))) return null
  const playBitrate = isMetingDownloadBitrate(bitrate) ? bitrate : undefined
  return (await readMetingMedia(source.server, 'url', source.id, playBitrate)) || null
}

function contentDisposition(fileName: string) {
  const ext = fileName.includes('.') ? fileName.slice(fileName.lastIndexOf('.')) : ''
  const asciiBase = fileName
    .slice(0, fileName.length - ext.length)
    .replace(/[^\x20-\x7E]/g, '')
    .trim()
  const ascii = `${asciiBase || 'track'}${ext}`.replaceAll('"', '')
  return (
    `attachment; filename="${ascii}"; filename*=UTF-8''` +
    encodeURIComponent(fileName).replaceAll("'", '%27')
  )
}

function taggedDownloadResponse(
  buffer: Buffer,
  fileName: string,
  ext: string,
  contentType: string,
) {
  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': AUDIO_MIME[ext] || contentType || 'application/octet-stream',
      'Content-Length': String(buffer.length),
      'Content-Disposition': contentDisposition(fileName),
      'Cache-Control': 'no-store',
    },
  })
}

export async function buildOstSongDownloadResponse(input: {
  song: OstSongDownloadTagSource & { mediaType: string }
  filename?: string
  quality?: string
  bitrate?: number
}): Promise<Response> {
  const resolved = await resolveOstSongDownloadUrl(input.song.url, input.quality, input.bitrate)
  if (!resolved) {
    return Response.json({ error: '无法获取这首曲目的音频' }, { status: 404 })
  }

  const [audio, tags] = await Promise.all([
    loadOstSongDownloadAudio({ songUrl: input.song.url, resolved }),
    collectOstSongDownloadTags(input.song).catch((error) => {
      console.warn('[ost-song-download] Failed to collect track tags', error)
      return null
    }),
  ])
  if (audio instanceof Response) return audio

  let tagged = audio.buffer
  if (tags) {
    try {
      tagged = embedOstAudioTags(audio.buffer, tags)
    } catch (error) {
      console.warn('[ost-song-download] Failed to embed track tags', error)
    }
  }
  const detected = detectOstAudioFormat(tagged)
  const ext =
    detected ||
    extensionFromAudioHint({
      mediaType: input.song.mediaType,
      contentType: audio.contentType,
      url: audio.url,
      filePath: audio.url,
    })
  const fileName = `${sanitizeOstDownloadName(input.filename || input.song.name)}.${ext}`
  return taggedDownloadResponse(tagged, fileName, ext, audio.contentType)
}
