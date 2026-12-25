import { asc, eq } from 'drizzle-orm'
import { z } from 'zod'

import { requestMeting } from './meting'
import { getNeteaseEnhancedService } from './netease-playback'
import { loadOstSongDownloadCover, loadOstSongDownloadLyrics } from './ost-song-download-assets'
import { classifyOstSongSource, type OstSongDownloadSource } from './ost-song-source'
import { GameInfoTable, GameOstSongsTable, GameOstTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { api } from '@/lib/request-utils'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'

import type { OstAudioTags } from './ost-audio-tags'
import type { MetingServer } from '@/features/ost/meting-types'

const songDetailSchema = z
  .object({
    code: z.number().optional(),
    songs: z
      .array(
        z
          .object({
            no: z.number().optional(),
            ar: z.array(z.object({ name: z.string().optional() }).passthrough()).optional(),
            al: z
              .object({
                name: z.string().optional(),
                picUrl: z.string().optional(),
              })
              .passthrough()
              .optional(),
          })
          .passthrough(),
      )
      .optional(),
  })
  .passthrough()

export type OstSongDownloadTagSource = {
  id: number
  gameId: number
  ostId: number
  name: string
  url: string
  lyricsText: string
  lyricsPath: string
}

type RemoteSongInfo = {
  artist: string
  album: string
  cover: string
  track: string
}

async function readNeteaseSongInfo(id: string) {
  const service = await getNeteaseEnhancedService()
  if (!service) return null
  try {
    const { data } = await api.request({
      method: 'GET',
      url: service.apiBase + '/song/detail',
      params: { ids: id },
      headers: service.cookie ? { Cookie: service.cookie } : undefined,
      timeout: 8000,
    })
    const parsed = songDetailSchema.safeParse(data)
    const song = parsed.success ? parsed.data.songs?.[0] : undefined
    if (!song) return null
    return {
      artist:
        song.ar
          ?.map((artist) => artist.name?.trim())
          .filter(Boolean)
          .join(' / ') || '',
      album: song.al?.name?.trim() ?? '',
      cover: song.al?.picUrl?.trim() ?? '',
      track: song.no && song.no > 0 ? String(song.no) : '',
    }
  } catch {
    return null
  }
}

async function readMetingSongInfo(
  server: MetingServer,
  id: string,
): Promise<RemoteSongInfo | null> {
  if (!(await isPlatformEnabledOnServer('meting', 'music-service'))) return null
  try {
    const songs = await requestMeting({ server, type: 'song', id })
    const song = songs.find((item) => item.id === id || item.urlId === id) ?? songs[0]
    if (!song) return null
    return {
      artist: song.artist.trim(),
      album: song.album.trim(),
      cover: '',
      track: '',
    }
  } catch {
    return null
  }
}

async function readRemoteSongInfo(
  source: OstSongDownloadSource | null,
): Promise<RemoteSongInfo | null> {
  if (source?.kind === 'netease') {
    const netease = await readNeteaseSongInfo(source.id)
    if (netease?.artist) return netease
    const meting = await readMetingSongInfo('netease', source.id)
    if (!netease) return meting
    return {
      artist: netease.artist || meting?.artist || '',
      album: netease.album || meting?.album || '',
      cover: netease.cover,
      track: netease.track,
    }
  }
  if (source?.kind === 'meting') return readMetingSongInfo(source.server, source.id)
  return null
}

async function albumTrackNumber(ostId: number, songId: number) {
  const rows = await db
    .select({ id: GameOstSongsTable.id })
    .from(GameOstSongsTable)
    .where(eq(GameOstSongsTable.ostId, ostId))
    .orderBy(asc(GameOstSongsTable.id))
  const index = rows.findIndex((row) => row.id === songId)
  return index >= 0 ? String(index + 1) : ''
}

export async function collectOstSongDownloadTags(
  song: OstSongDownloadTagSource,
): Promise<OstAudioTags> {
  const source = classifyOstSongSource(song.url)
  const [[album], [game], lyrics, remote, track] = await Promise.all([
    db
      .select({ name: GameOstTable.name, cover: GameOstTable.cover })
      .from(GameOstTable)
      .where(eq(GameOstTable.id, song.ostId))
      .limit(1),
    db
      .select({ name: GameInfoTable.name, nameCn: GameInfoTable.nameCn })
      .from(GameInfoTable)
      .where(eq(GameInfoTable.id, song.gameId))
      .limit(1),
    loadOstSongDownloadLyrics(song).catch(() => ''),
    readRemoteSongInfo(source),
    albumTrackNumber(song.ostId, song.id),
  ])

  const cover =
    (await loadOstSongDownloadCover(album?.cover ?? '').catch(() => null)) ||
    (remote?.cover ? await loadOstSongDownloadCover(remote.cover).catch(() => null) : null)

  return {
    title: song.name.trim(),
    artist: remote?.artist || game?.nameCn.trim() || game?.name.trim() || '',
    album: album?.name.trim() || remote?.album || '',
    track: remote?.track || track,
    lyrics,
    cover,
  }
}
