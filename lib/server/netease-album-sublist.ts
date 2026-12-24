import { z } from 'zod'

import { api } from '@/lib/request-utils'
import { isHttpUrl } from '@/lib/server/meting'
import { resolveNeteaseCookie } from '@/lib/server/netease-cookie'
import {
  NeteasePlaylistError,
  resolveCurrentNeteaseUser,
  type NeteasePlaylistUser,
} from '@/lib/server/netease-playlists'
import { readPlatformSettings, resolveEnhancedApiBase } from '@/lib/server/platform-settings'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'

import type { UnifiedSearchResult } from '@/features/ost/types'

const MAX_ALBUMS = 1000
const FETCH_LIMIT = 100
const CACHE_TTL_MS = 60_000

const artistSchema = z.object({ name: z.string().optional() }).passthrough()
const albumSchema = z
  .object({
    id: z.number(),
    name: z.string(),
    picUrl: z.string().optional(),
    size: z.number().optional(),
    artist: artistSchema.optional(),
    artists: z.array(artistSchema).optional(),
  })
  .passthrough()

const sublistSchema = z
  .object({
    code: z.number(),
    data: z.array(albumSchema).optional(),
    count: z.number().optional(),
    hasMore: z.boolean().optional(),
  })
  .passthrough()

const cache = new Map<
  string,
  { expires: number; items: UnifiedSearchResult[]; user: NeteasePlaylistUser }
>()

export type NeteaseAlbumSublistResult = {
  items: UnifiedSearchResult[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
  user: NeteasePlaylistUser
}

function isPositiveSafeId(value: number) {
  return Number.isSafeInteger(value) && value > 0
}

function artistName(album: z.infer<typeof albumSchema>) {
  return (
    album.artists
      ?.map((artist) => artist.name)
      .filter(Boolean)
      .join(' / ') || album.artist?.name
  )
}

function toAlbumItem(album: z.infer<typeof albumSchema>): UnifiedSearchResult {
  if (!isPositiveSafeId(album.id) || typeof album.name !== 'string') {
    throw new NeteasePlaylistError('网易云收藏专辑信息无效')
  }
  return {
    source: 'meting-api',
    id: `netease:album:${album.id}`,
    name: album.name,
    artist: artistName(album),
    cover: isHttpUrl(album.picUrl) ? album.picUrl : '',
    type: 'album',
    songCount: album.size,
    url: `https://music.163.com/#/album?id=${album.id}`,
  }
}

async function requestSublist(prefer: 'enhanced' | 'meting', offset: number) {
  const cookie = await resolveNeteaseCookie(prefer)
  if (!cookie) {
    throw new NeteasePlaylistError('读取收藏专辑需要在平台设置中填写 MUSIC_U / 网易云 Cookie', 400)
  }

  const { enhanced } = await readPlatformSettings()
  const enhancedEnabled = await isPlatformEnabledOnServer('enhanced', 'music-service')
  const apiBase = enhancedEnabled ? resolveEnhancedApiBase(enhanced) : 'https://music.163.com/api'
  const usesPublicApi = new URL(apiBase).hostname === 'music.163.com'
  const params = { limit: FETCH_LIMIT, offset }
  const headers = {
    Referer: 'https://music.163.com/',
    Accept: 'application/json',
    Cookie: cookie,
  }

  const requestAt = async (base: string) => {
    const { data } = await api.request<unknown>({
      method: 'GET',
      url: `${base.replace(/\/$/, '')}/album/sublist`,
      params,
      headers,
      timeout: 20000,
    })
    return data
  }

  if (usesPublicApi) return requestAt(apiBase)
  try {
    return await requestAt(apiBase)
  } catch {
    return requestAt('https://music.163.com/api')
  }
}

async function fetchSubscribedAlbums(prefer: 'enhanced' | 'meting') {
  const albums: z.infer<typeof albumSchema>[] = []
  let offset = 0
  while (albums.length < MAX_ALBUMS) {
    const payload = await requestSublist(prefer, offset)
    const parsed = sublistSchema.safeParse(payload)
    if (!parsed.success || parsed.data.code !== 200) {
      throw new NeteasePlaylistError('无法读取收藏专辑，请检查 Cookie 是否有效', 401)
    }
    const batch = parsed.data.data ?? []
    albums.push(...batch)
    if (!parsed.data.hasMore || batch.length === 0) break
    offset += batch.length
  }
  return albums.slice(0, MAX_ALBUMS)
}

export async function listNeteaseSubscribedAlbums(options: {
  uid?: string
  prefer?: 'enhanced' | 'meting'
  page?: number
  pageSize?: number
}): Promise<NeteaseAlbumSublistResult> {
  const prefer = options.prefer ?? 'enhanced'
  const rawPage = options.page ?? 1
  const rawPageSize = options.pageSize ?? 10
  const page = Number.isInteger(rawPage) ? Math.min(Math.max(rawPage, 1), 1000) : 1
  const pageSize = Number.isInteger(rawPageSize) ? Math.min(Math.max(rawPageSize, 1), 100) : 10

  const requestedUid = options.uid?.trim() || ''
  if (requestedUid && !/^\d{1,20}$/.test(requestedUid)) {
    throw new NeteasePlaylistError('请输入有效的网易云用户 ID', 400)
  }

  const user = await resolveCurrentNeteaseUser(prefer)
  if (requestedUid && requestedUid !== user.id) {
    throw new NeteasePlaylistError('收藏专辑仅支持当前登录账号，请留空或填写当前账号 ID', 400)
  }

  const cacheKey = `${prefer}:${user.id}`
  const cached = cache.get(cacheKey)
  const items =
    cached && cached.expires > Date.now()
      ? cached.items
      : (await fetchSubscribedAlbums(prefer)).map(toAlbumItem)
  if (!cached || cached.expires <= Date.now()) {
    cache.set(cacheKey, { expires: Date.now() + CACHE_TTL_MS, items, user })
  }

  const offset = (page - 1) * pageSize
  const pageItems = items.slice(offset, offset + pageSize)
  return {
    items: pageItems,
    total: items.length,
    page,
    pageSize,
    hasMore: offset + pageItems.length < items.length,
    user,
  }
}
