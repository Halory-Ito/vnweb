import { parseMetingRef } from '@/features/ost/meting-types'

const NETEASE_PLAYBACK_ID = /\/api\/ost\/netease\/(?:playback|lyric)\?id=(\d{1,30})(?:&|$)/
const METING_SONG_ID = /[?&]id=([a-zA-Z0-9_-]{1,100})(?:&|$)/

export function normalizeOstSourceRef(value: unknown): string {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed) return ''
  try {
    const input = parseMetingRef(trimmed)
    if (input.type !== 'album' && input.type !== 'playlist') return ''
    return `${input.server}:${input.type}:${input.id}`
  } catch {
    return ''
  }
}

export function readNeteaseSongId(song: {
  url?: string
  lyricsPath?: string
  neteaseId?: number
}): string {
  if (
    typeof song.neteaseId === 'number' &&
    Number.isSafeInteger(song.neteaseId) &&
    song.neteaseId > 0
  ) {
    return String(song.neteaseId)
  }

  for (const value of [song.url, song.lyricsPath]) {
    const text = value?.trim() ?? ''
    if (!text) continue
    const playbackId = text.match(NETEASE_PLAYBACK_ID)?.[1]
    if (playbackId) return playbackId
    if (text.includes('/api/ost/meting?') && /(?:\?|&)server=netease(?:&|$)/.test(text)) {
      const metingId = text.match(METING_SONG_ID)?.[1]
      if (metingId && /^\d{1,30}$/.test(metingId)) return metingId
    }
  }

  return ''
}

export function collectNeteaseSongIds(
  songs: Array<{ url?: string; lyricsPath?: string; neteaseId?: number }> | undefined,
): string[] {
  return [...new Set((songs ?? []).map(readNeteaseSongId).filter(Boolean))].toSorted()
}

export function sameSongIdSet(left: string[], right: string[]) {
  return (
    left.length > 0 &&
    left.length === right.length &&
    left.every((id, index) => id === right[index])
  )
}
