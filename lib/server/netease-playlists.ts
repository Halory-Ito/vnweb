import { z } from 'zod'

import { api } from '@/lib/request-utils'
import { isHttpUrl } from '@/lib/server/meting'
import { resolveNeteaseCookie } from '@/lib/server/netease-cookie'
import { readPlatformSettings, resolveEnhancedApiBase } from '@/lib/server/platform-settings'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'

import type { UnifiedSearchResult } from '@/features/ost/types'
import type { AlbumSong } from '@/lib/server/netease-albums'

const MAX_PLAYLISTS = 1000
const PLAYLIST_FETCH_LIMIT = 100
const TRACK_PAGE_SIZE = 500
const PLAYLIST_CACHE_TTL_MS = 60_000

const playlistCache = new Map<
  string,
  { expires: number; items: UnifiedSearchResult[]; user: NeteasePlaylistUser }
>()

export class NeteasePlaylistError extends Error {
  status: number
  constructor(message: string, status = 502) {
    super(message)
    this.status = status
  }
}

const artistSchema = z.object({ name: z.string().optional() }).passthrough()
const songSchema = z
  .object({
    id: z.number(),
    name: z.string(),
    duration: z.number().optional(),
    dt: z.number().optional(),
    alias: z.array(z.string()).optional(),
    tns: z.array(z.string()).optional(),
    artists: z.array(artistSchema).optional(),
    ar: z.array(artistSchema).optional(),
  })
  .passthrough()

const playlistSummarySchema = z
  .object({
    id: z.number(),
    name: z.string(),
    coverImgUrl: z.string().optional(),
    trackCount: z.number().optional(),
    creator: z.object({ nickname: z.string().optional() }).passthrough().optional(),
  })
  .passthrough()

const userPlaylistResponseSchema = z
  .object({
    code: z.number(),
    more: z.boolean().optional(),
    playlist: z.array(playlistSummarySchema).optional(),
  })
  .passthrough()

const playlistDetailSchema = z
  .object({
    code: z.number(),
    playlist: z
      .object({
        id: z.number(),
        name: z.string(),
        coverImgUrl: z.string().optional(),
        trackCount: z.number().optional(),
        tracks: z.array(songSchema).optional(),
        trackIds: z.array(z.object({ id: z.number() }).passthrough()).optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough()

const playlistTracksSchema = z
  .object({
    code: z.number(),
    songs: z.array(songSchema).optional(),
  })
  .passthrough()

const songDetailSchema = z
  .object({
    code: z.number(),
    songs: z.array(songSchema).optional(),
  })
  .passthrough()

const loginStatusSchema = z
  .object({
    code: z.number().optional(),
    data: z
      .object({
        code: z.number().optional(),
        account: z.object({ id: z.number().optional() }).passthrough().nullable().optional(),
        profile: z
          .object({
            userId: z.number().optional(),
            nickname: z.string().optional(),
          })
          .passthrough()
          .nullable()
          .optional(),
      })
      .passthrough()
      .optional(),
    account: z.object({ id: z.number().optional() }).passthrough().nullable().optional(),
    profile: z
      .object({
        userId: z.number().optional(),
        nickname: z.string().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
  })
  .passthrough()

export type NeteasePlaylistUser = {
  id: string
  nickname: string
}

export type NeteasePlaylistSearchResult = {
  items: UnifiedSearchResult[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
  user: NeteasePlaylistUser
}

export type NeteaseRequestTarget = {
  apiBase: string
  usesPublicApi: boolean
  cookie: string
}

function isPositiveSafeId(value: number) {
  return Number.isSafeInteger(value) && value > 0
}

function readUserId(value: unknown): string | undefined {
  if (typeof value !== 'number' || !isPositiveSafeId(value)) return
  return String(value)
}

export async function resolveNeteaseRequestTarget(
  prefer: 'enhanced' | 'meting',
): Promise<NeteaseRequestTarget> {
  const cookie = await resolveNeteaseCookie(prefer)
  const enhancedEnabled = await isPlatformEnabledOnServer('enhanced', 'music-service')
  if (!enhancedEnabled) {
    return { apiBase: 'https://music.163.com/api', usesPublicApi: true, cookie }
  }
  const { enhanced } = await readPlatformSettings()
  const apiBase = resolveEnhancedApiBase(enhanced)
  return {
    apiBase,
    usesPublicApi: new URL(apiBase).hostname === 'music.163.com',
    cookie,
  }
}

async function requestJson(
  base: string,
  path: string,
  params: Record<string, string | number>,
  cookie: string,
) {
  const { data } = await api.request<unknown>({
    method: 'GET',
    url: `${base.replace(/\/$/, '')}${path}`,
    params,
    headers: {
      Referer: 'https://music.163.com/',
      Accept: 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    timeout: 20000,
  })
  return data
}

export async function requestNetease(
  target: NeteaseRequestTarget,
  publicPath: string,
  publicParams: Record<string, string | number>,
  servicePath: string,
  serviceParams: Record<string, string | number>,
) {
  if (target.usesPublicApi) {
    return requestJson(target.apiBase, publicPath, publicParams, target.cookie)
  }
  try {
    return await requestJson(target.apiBase, servicePath, serviceParams, target.cookie)
  } catch {
    return requestJson('https://music.163.com/api', publicPath, publicParams, target.cookie)
  }
}

function parseLoginUser(payload: unknown): NeteasePlaylistUser | null {
  const parsed = loginStatusSchema.safeParse(payload)
  if (!parsed.success) return null
  const data = parsed.data.data ?? parsed.data
  const id = readUserId(data.profile?.userId) || readUserId(data.account?.id)
  if (!id) return null
  return { id, nickname: data.profile?.nickname?.trim() || '' }
}

export async function resolveCurrentNeteaseUser(
  prefer: 'enhanced' | 'meting' = 'enhanced',
): Promise<NeteasePlaylistUser> {
  const target = await resolveNeteaseRequestTarget(prefer)
  if (!target.cookie) {
    throw new NeteasePlaylistError(
      '请输入网易云用户 ID，或在平台设置中填写 MUSIC_U / 网易云 Cookie',
      400,
    )
  }

  if (!target.usesPublicApi) {
    try {
      const payload = await requestJson(target.apiBase, '/login/status', {}, target.cookie)
      const user = parseLoginUser(payload)
      if (user) return user
    } catch {
      // Enhanced 登录态不可用时回退到网易云公开账号接口
    }
  }

  const payload = await requestJson(
    'https://music.163.com/api',
    '/nuser/account/get',
    {},
    target.cookie,
  )
  const user = parseLoginUser(payload)
  if (!user) {
    throw new NeteasePlaylistError('无法识别当前网易云账号，请检查 Cookie 或改为填写用户 ID', 401)
  }
  return user
}

function toPlaylistItem(playlist: z.infer<typeof playlistSummarySchema>): UnifiedSearchResult {
  if (!isPositiveSafeId(playlist.id) || typeof playlist.name !== 'string') {
    throw new NeteasePlaylistError('网易云歌单信息无效')
  }
  return {
    source: 'meting-api',
    id: `netease:playlist:${playlist.id}`,
    name: playlist.name,
    artist: playlist.creator?.nickname,
    cover: isHttpUrl(playlist.coverImgUrl) ? playlist.coverImgUrl : '',
    type: 'playlist',
    songCount: playlist.trackCount,
    url: `https://music.163.com/#/playlist?id=${playlist.id}`,
  }
}

async function fetchUserPlaylists(target: NeteaseRequestTarget, uid: string) {
  const playlists: z.infer<typeof playlistSummarySchema>[] = []
  let offset = 0

  while (playlists.length < MAX_PLAYLISTS) {
    const payload = await requestNetease(
      target,
      '/user/playlist',
      { uid, offset, limit: PLAYLIST_FETCH_LIMIT },
      '/user/playlist',
      { uid, offset, limit: PLAYLIST_FETCH_LIMIT },
    )
    const parsed = userPlaylistResponseSchema.safeParse(payload)
    if (!parsed.success || parsed.data.code !== 200) {
      throw new NeteasePlaylistError('网易云歌单列表返回异常')
    }
    const batch = parsed.data.playlist ?? []
    playlists.push(...batch)
    if (!parsed.data.more || batch.length === 0) break
    offset += batch.length
  }

  return playlists.slice(0, MAX_PLAYLISTS)
}

export async function listNeteaseUserPlaylists(options: {
  uid?: string
  prefer?: 'enhanced' | 'meting'
  page?: number
  pageSize?: number
}): Promise<NeteasePlaylistSearchResult> {
  const prefer = options.prefer ?? 'enhanced'
  const rawPage = options.page ?? 1
  const rawPageSize = options.pageSize ?? 10
  const page = Number.isInteger(rawPage) ? Math.min(Math.max(rawPage, 1), 1000) : 1
  const pageSize = Number.isInteger(rawPageSize) ? Math.min(Math.max(rawPageSize, 1), 100) : 10

  const requestedUid = options.uid?.trim() || ''
  if (requestedUid && !/^\d{1,20}$/.test(requestedUid)) {
    throw new NeteasePlaylistError('请输入有效的网易云用户 ID', 400)
  }
  const user = requestedUid
    ? { id: requestedUid, nickname: '' }
    : await resolveCurrentNeteaseUser(prefer)

  const cacheKey = `${prefer}:${user.id}`
  const cached = playlistCache.get(cacheKey)
  const target = await resolveNeteaseRequestTarget(prefer)
  const items =
    cached && cached.expires > Date.now()
      ? cached.items
      : (await fetchUserPlaylists(target, user.id)).map(toPlaylistItem)
  const resolvedUser = {
    id: user.id,
    nickname: user.nickname || cached?.user.nickname || items[0]?.artist || '',
  }
  if (!cached || cached.expires <= Date.now()) {
    playlistCache.set(cacheKey, {
      expires: Date.now() + PLAYLIST_CACHE_TTL_MS,
      items,
      user: resolvedUser,
    })
  }
  const offset = (page - 1) * pageSize
  const pageItems = items.slice(offset, offset + pageSize)

  return {
    items: pageItems,
    total: items.length,
    page,
    pageSize,
    hasMore: offset + pageItems.length < items.length,
    user: resolvedUser,
  }
}

function toAlbumSong(song: z.infer<typeof songSchema>): AlbumSong {
  return {
    id: song.id,
    name: song.name,
    duration: song.duration,
    dt: song.dt,
    alias: song.alias,
    tns: song.tns,
    artists: song.artists,
    ar: song.ar,
  }
}

async function fetchPlaylistTracks(
  target: NeteaseRequestTarget,
  id: string,
  expectedCount: number,
) {
  const songs: AlbumSong[] = []
  let offset = 0

  while (songs.length < expectedCount || (expectedCount <= 0 && offset === 0)) {
    const payload = await requestNetease(
      target,
      '/playlist/track/all',
      { id, limit: TRACK_PAGE_SIZE, offset },
      '/playlist/track/all',
      { id, limit: TRACK_PAGE_SIZE, offset },
    )
    const parsed = playlistTracksSchema.safeParse(payload)
    if (!parsed.success || parsed.data.code !== 200 || !parsed.data.songs) break
    const batch = parsed.data.songs.filter(
      (song) => isPositiveSafeId(song.id) && typeof song.name === 'string',
    )
    if (!batch.length) break
    songs.push(...batch.map(toAlbumSong))
    if (batch.length < TRACK_PAGE_SIZE) break
    offset += batch.length
  }

  return songs
}

async function fetchSongsByIds(target: NeteaseRequestTarget, ids: number[]) {
  const songs: AlbumSong[] = []
  for (let start = 0; start < ids.length; start += 100) {
    const batchIds = ids.slice(start, start + 100)
    const idsParam = `[${batchIds.join(',')}]`
    const payload = await requestNetease(
      target,
      '/song/detail',
      { ids: idsParam },
      '/song/detail',
      { ids: batchIds.join(',') },
    )
    const parsed = songDetailSchema.safeParse(payload)
    if (!parsed.success || parsed.data.code !== 200 || !parsed.data.songs) {
      throw new NeteasePlaylistError('网易云歌单曲目读取失败')
    }
    songs.push(
      ...parsed.data.songs
        .filter((song) => isPositiveSafeId(song.id) && typeof song.name === 'string')
        .map(toAlbumSong),
    )
  }
  return songs
}

export async function getNeteasePlaylist(id: string, prefer: 'enhanced' | 'meting' = 'enhanced') {
  const target = await resolveNeteaseRequestTarget(prefer)
  const payload = await requestNetease(target, '/v6/playlist/detail', { id }, '/playlist/detail', {
    id,
  })
  const parsed = playlistDetailSchema.safeParse(payload)
  const playlist = parsed.success ? parsed.data.playlist : undefined
  if (
    !parsed.success ||
    parsed.data.code !== 200 ||
    !playlist ||
    String(playlist.id) !== id ||
    typeof playlist.name !== 'string'
  ) {
    throw new NeteasePlaylistError('网易云歌单不存在或无法读取')
  }

  const expectedCount =
    playlist.trackCount ?? playlist.trackIds?.length ?? playlist.tracks?.length ?? 0
  let songs: AlbumSong[] =
    playlist.tracks
      ?.filter((song) => isPositiveSafeId(song.id) && typeof song.name === 'string')
      .map(toAlbumSong) ?? []

  if (!songs.length || (expectedCount > 0 && songs.length < expectedCount)) {
    const allTracks = await fetchPlaylistTracks(target, id, expectedCount).catch(() => [])
    if (allTracks.length > songs.length) songs = allTracks
  }

  if ((!songs.length || (expectedCount > 0 && songs.length < expectedCount)) && playlist.trackIds) {
    const ids = playlist.trackIds.map((item) => item.id).filter(isPositiveSafeId)
    if (ids.length) {
      const detailed = await fetchSongsByIds(target, ids)
      if (detailed.length > songs.length) songs = detailed
    }
  }

  if (!songs.length) throw new NeteasePlaylistError('网易云歌单曲目为空')

  return {
    name: playlist.name,
    cover: isHttpUrl(playlist.coverImgUrl) ? playlist.coverImgUrl : '',
    songs,
  }
}
