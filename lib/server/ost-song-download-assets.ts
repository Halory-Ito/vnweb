import fs from 'node:fs'

import { readMetingMedia } from './meting'
import { getNeteaseLyric } from './netease-playback'
import { classifyOstSongSource, resolveLocalOstAsset } from './ost-song-source'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'

import type { OstAudioCover } from './ost-audio-tags'

export type OstSongDownloadLyricSource = {
  url: string
  lyricsText: string
  lyricsPath: string
}

const MAX_COVER_BYTES = 8 * 1024 * 1024

function coverMime(buffer: Buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg'
  }
  if (buffer.length >= 8 && buffer.toString('hex', 0, 8) === '89504e470d0a1a0a') return 'image/png'
  if (buffer.length >= 6 && buffer.toString('ascii', 0, 3) === 'GIF') return 'image/gif'
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp'
  }
  return ''
}

function asCover(buffer: Buffer): OstAudioCover | null {
  if (buffer.length === 0 || buffer.length > MAX_COVER_BYTES) return null
  const mime = coverMime(buffer)
  return mime ? { mime, data: buffer } : null
}

function remoteHeaders(url: string): HeadersInit {
  const headers: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  }
  try {
    const host = new URL(url).hostname
    if (host.endsWith('163.com') || host.endsWith('126.net') || host.endsWith('music.126.net')) {
      headers.Referer = 'https://music.163.com/'
    }
  } catch {
    // Ignore invalid cover URLs.
  }
  return headers
}

export async function loadOstSongDownloadCover(source: string): Promise<OstAudioCover | null> {
  const value = source.trim()
  if (!value) return null
  if (value.startsWith('/assets/')) {
    const filePath = resolveLocalOstAsset(value)
    if (!filePath) return null
    return asCover(fs.readFileSync(filePath))
  }
  if (!/^https?:\/\//i.test(value)) return null
  const response = await fetch(value, { redirect: 'follow', headers: remoteHeaders(value) })
  if (!response.ok) return null
  return asCover(Buffer.from(await response.arrayBuffer()))
}

export async function loadOstSongDownloadLyrics(song: OstSongDownloadLyricSource) {
  const inline = song.lyricsText.trim()
  if (inline) return inline

  const path = song.lyricsPath.trim()
  if (path.startsWith('/assets/')) {
    const filePath = resolveLocalOstAsset(path)
    if (filePath) return fs.readFileSync(filePath, 'utf8').trim()
  }
  if (/^https?:\/\//i.test(path)) {
    try {
      const response = await fetch(path, { redirect: 'follow', headers: remoteHeaders(path) })
      if (response.ok) return (await response.text()).trim()
    } catch {
      // Fall through to the song source lyric lookup.
    }
  }

  const source = classifyOstSongSource(song.url)
  if (source?.kind === 'netease') return (await getNeteaseLyric(source.id)).trim()
  if (source?.kind === 'meting' && (await isPlatformEnabledOnServer('meting', 'music-service'))) {
    try {
      return (await readMetingMedia(source.server, 'lyric', source.id)).trim()
    } catch {
      return ''
    }
  }
  return ''
}
