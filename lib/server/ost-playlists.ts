import { requestMeting, metingDetails } from './meting'
import { getNeteaseEnhancedService } from './netease-playback'
import { getNeteasePlaylist } from './netease-playlists'
import { NETEASE_LYRIC_PATH, NETEASE_PLAYBACK_PATH } from '@/features/ost/ost-api'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'

import type { MetingSong } from './meting'
import type { AlbumSong } from './netease-albums'
import type { UnifiedAlbumDetails } from '@/features/ost/types'

function formatPlaylistSongMetadata(metadata: AlbumSong) {
  const ms = metadata.dt || metadata.duration || 0
  const seconds = Math.floor(ms / 1000)
  return {
    artist: (metadata.ar || metadata.artists)
      ?.map((artist) => artist.name)
      .filter(Boolean)
      .join(' / '),
    alias: (metadata.tns?.length ? metadata.tns : metadata.alias)?.join(' / '),
    duration:
      ms > 0
        ? `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
        : undefined,
  }
}

export async function getOstPlaylist(
  id: string,
  prefer: 'enhanced' | 'meting' = 'enhanced',
): Promise<UnifiedAlbumDetails> {
  if (await getNeteaseEnhancedService()) {
    const playlist = await getNeteasePlaylist(id, prefer)
    return {
      source: 'netease',
      name: playlist.name,
      cover: playlist.cover,
      songs: playlist.songs.map((song) => ({
        ...formatPlaylistSongMetadata(song),
        name: song.name,
        url: `${NETEASE_PLAYBACK_PATH}?id=${song.id}`,
        lyricsPath: `${NETEASE_LYRIC_PATH}?id=${song.id}`,
        neteaseId: song.id,
      })),
    }
  }

  if (!(await isPlatformEnabledOnServer('meting', 'music-service')))
    throw new Error('请配置 Enhanced API 地址或开启 Meting')
  const [playlist, playlistTracks] = await Promise.all([
    getNeteasePlaylist(id, prefer),
    requestMeting({ server: 'netease', type: 'playlist', id }),
  ])
  return buildOstPlaylist(id, playlist, playlistTracks)
}

async function buildOstPlaylist(
  id: string,
  playlist: Awaited<ReturnType<typeof getNeteasePlaylist>>,
  playlistTracks: MetingSong[],
): Promise<UnifiedAlbumDetails> {
  const tracks = playlistTracks.length
    ? playlistTracks
    : await readPlaylistTracks(playlist.songs.map((song) => String(song.id)))
  const details = await metingDetails({ server: 'netease', type: 'playlist', id }, tracks)
  const byId = new Map(tracks.map((track, index) => [track.id, details.songs[index]]))
  const songs = playlist.songs.map((metadata) => {
    const song = byId.get(String(metadata.id))
    if (!song) throw new Error('Meting 未返回完整歌单曲目')
    const meta = formatPlaylistSongMetadata(metadata)
    return {
      ...song,
      ...meta,
      name: metadata.name,
      artist: meta.artist || song.artist,
    }
  })
  return { ...details, name: playlist.name, cover: playlist.cover || details.cover, songs }
}

async function readPlaylistTracks(ids: string[]): Promise<MetingSong[]> {
  const tracks: MetingSong[] = []
  for (let start = 0; start < ids.length; start += 6) {
    const batch = await Promise.all(
      ids.slice(start, start + 6).map(async (id) => {
        const songs = await requestMeting({ server: 'netease', type: 'song', id })
        const song = songs.find((item) => item.id === id)
        if (!song) throw new Error('Meting 未返回对应歌单曲目')
        return song
      }),
    )
    tracks.push(...batch)
  }
  return tracks
}
