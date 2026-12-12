import axios from 'axios'

import { isPlatformEnabledOnServer } from './platform-visibility'
import { fetchSteamAppDetails, toSteamStoreUrl } from '@/app/api/game/steam-import/_shared'
import { mapBGMSubjectToGameInfo } from '@/features/game/import-api'
import { readPlatformSettings } from '@/lib/server/platform-settings'
import { getYmgalClientToken } from '@/lib/server/ymgal-auth'
import { BGMClient, SGDBClient, VNDBClient } from '@/lib/vndb-client'

import type { GameInfo } from '@/types/game'

export const SCAN_PROVIDER_IDS = ['bangumi', 'vndb', 'ymgal', 'steam', 'steamgriddb'] as const
export type ScanProviderId = (typeof SCAN_PROVIDER_IDS)[number]

export const SCAN_PROVIDER_LABELS: Record<ScanProviderId, string> = {
  bangumi: 'Bangumi',
  vndb: 'VNDB',
  ymgal: 'YMGal',
  steam: 'Steam',
  steamgriddb: 'SteamGrid DB',
}

const SCAN_PROVIDER_SET = new Set<string>(SCAN_PROVIDER_IDS)

export function isValidScanProvider(value: string): value is ScanProviderId {
  return SCAN_PROVIDER_SET.has(value)
}

export function isAbortError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false
  }
  const candidate = error as { name?: string; code?: string }
  return (
    candidate.name === 'AbortError' ||
    candidate.name === 'CanceledError' ||
    candidate.code === 'ERR_CANCELED'
  )
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    const error = new Error('扫描已中断')
    error.name = 'AbortError'
    throw error
  }
}

type BGMSubject = { id?: number }
type BGMSearchResponse = { data?: BGMSubject[] }

type SGDBGame = { id?: number; name?: string; release_date?: number }
type SGDBImage = { url?: string | URL }

type VndbSearchResponse = { results?: Array<{ id?: string }> }
type VndbDetailResponse = {
  id?: string
  title?: string
  alttitle?: string | null
  aliases?: string[]
  released?: string | null
  image?: { url?: string } | null
  description?: string | null
  tags?: Array<{ name?: string }>
  developers?: Array<{ name?: string }>
  platforms?: string[]
  extlinks?: Array<{ label?: string; url?: string }>
}

type YMGalApiResponse<T> = {
  success?: boolean
  msg?: string
  data?: T
}
type YMGalListData = { result?: Array<{ id?: number }> }
type YMGalStaff = { empName?: string; jobName?: string }
type YMGalRelease = { platform?: string }
type YMGalWebsite = { title?: string; link?: string }
type YMGalExtensionName = { name?: string }
type YMGalGame = {
  gid?: number
  name?: string
  chineseName?: string
  introduction?: string
  mainImg?: string
  releaseDate?: string
  typeDesc?: string
  restricted?: boolean
  website?: YMGalWebsite[]
  staff?: YMGalStaff[]
  releases?: YMGalRelease[]
  extensionName?: YMGalExtensionName[]
}

type SteamStoreSearchResponse = {
  items?: Array<{ id?: number }>
}

const toSGDBGameInfo = (game?: SGDBGame, grids: SGDBImage[] = []): GameInfo => {
  const rawCover = grids[0]?.url
  const cover = typeof rawCover === 'string' ? rawCover : rawCover?.toString() || ''
  const releaseDate =
    typeof game?.release_date === 'number' && game.release_date > 0
      ? new Date(game.release_date * 1000).toISOString().slice(0, 10)
      : ''

  return {
    date: releaseDate,
    cover,
    summary: '',
    name: game?.name ?? '',
    nameCn: game?.name ?? '',
    tags: [],
    nsfw: false,
    ailases: [],
    platforms: [],
    gameType: '',
    gameEngine: '',
    websites: [],
    links: [],
    music: '',
    script: '',
    graphic: '',
    originalPainter: '',
    animationProduction: '',
    developer: '',
    publisher: '',
    programmer: '',
  }
}

const toVndbGameInfo = (entry: VndbDetailResponse): GameInfo => {
  const title = entry.title ?? ''
  const altTitle = entry.alttitle ?? ''
  const developers = (entry.developers ?? []).map((item) => item.name ?? '').filter(Boolean)
  const extlinks = (entry.extlinks ?? [])
    .map((item) => {
      const label = item.label?.trim() || ''
      const url = item.url?.trim() || ''
      if (!label || !url) return null
      return { [label]: url }
    })
    .filter((item): item is Record<string, string> => item !== null)

  return {
    date: entry.released ?? '',
    cover: entry.image?.url ?? '',
    summary: entry.description ?? '',
    name: title,
    nameCn: altTitle || title,
    tags: (entry.tags ?? []).map((tag) => tag.name ?? '').filter(Boolean),
    nsfw: false,
    ailases: Array.from(new Set((entry.aliases ?? []).filter(Boolean))),
    platforms: (entry.platforms ?? []).filter(Boolean),
    gameType: 'VNDB',
    gameEngine: '',
    websites: extlinks,
    links: [],
    music: '',
    script: '',
    graphic: '',
    originalPainter: '',
    animationProduction: '',
    developer: developers.join(', '),
    publisher: developers.join(', '),
    programmer: '',
  }
}

const toYmgalGameInfo = (game: YMGalGame): GameInfo => {
  const staffList = game.staff ?? []
  const developers = staffList
    .filter((s) => s.jobName?.includes('开发') || s.jobName?.includes('制作'))
    .map((s) => s.empName ?? '')
    .filter(Boolean)
  const originalPainter = staffList
    .filter((s) => s.jobName?.includes('原画'))
    .map((s) => s.empName ?? '')
    .filter(Boolean)
    .join(', ')
  const script = staffList
    .filter((s) => s.jobName?.includes('剧本') || s.jobName?.includes('脚本'))
    .map((s) => s.empName ?? '')
    .filter(Boolean)
    .join(', ')
  const music = staffList
    .filter((s) => s.jobName?.includes('音乐'))
    .map((s) => s.empName ?? '')
    .filter(Boolean)
    .join(', ')

  const websites: Record<string, string>[] = (game.website ?? [])
    .filter((w) => w.title && w.link)
    .map((w) => ({ [w.title!]: w.link! }))
  const platforms = Array.from(
    new Set((game.releases ?? []).map((r) => r.platform ?? '').filter(Boolean)),
  )
  const aliases = (game.extensionName ?? []).map((e) => e.name ?? '').filter(Boolean)

  return {
    date: game.releaseDate ?? '',
    cover: game.mainImg ?? '',
    summary: game.introduction ?? '',
    name: game.name ?? '',
    nameCn: game.chineseName ?? '',
    tags: game.typeDesc ? [game.typeDesc] : [],
    nsfw: game.restricted ?? false,
    ailases: Array.from(new Set(aliases)),
    platforms,
    gameType: game.typeDesc ?? '',
    gameEngine: '',
    websites,
    links: [],
    music,
    script,
    graphic: '',
    originalPainter,
    animationProduction: '',
    developer: developers.join(', '),
    publisher: '',
    programmer: '',
  }
}

async function ymgalGet<T>(
  endpoint: string,
  params: Record<string, string | number>,
  signal?: AbortSignal,
): Promise<T> {
  const { ymgal } = await readPlatformSettings()
  throwIfAborted(signal)
  const token = await getYmgalClientToken(ymgal)
  throwIfAborted(signal)
  const res = await axios.get<T>(`${ymgal.baseUrl}${endpoint}`, {
    params,
    signal,
    timeout: 15_000,
    headers: {
      Accept: 'application/json;charset=utf-8',
      Authorization: `Bearer ${token}`,
      version: '1',
    },
  })
  return res.data
}

/** 按指定数据源关键词搜索首个匹配的外部条目 ID。 */
export async function searchGameIdByProvider(
  provider: ScanProviderId,
  keyword: string,
  signal?: AbortSignal,
): Promise<string | null> {
  throwIfAborted(signal)

  switch (provider) {
    case 'bangumi': {
      const response = await BGMClient.request<BGMSearchResponse>({
        method: 'POST',
        url: '/v0/search/subjects',
        data: { keyword, filter: { type: [4] } },
        params: { offset: 0, limit: 1 },
        signal,
      })
      return response.data.data?.[0]?.id ? String(response.data.data[0].id) : null
    }

    case 'steamgriddb': {
      const games = await SGDBClient.searchGame(keyword)
      throwIfAborted(signal)
      const first = games[0] as { id?: number } | undefined
      return first?.id ? String(first.id) : null
    }

    case 'vndb': {
      const response = await VNDBClient.request<VndbSearchResponse>({
        method: 'POST',
        url: '/vn',
        data: {
          filters: ['search', '=', keyword],
          fields: 'id',
          sort: 'searchrank',
          results: 1,
          page: 1,
        },
        signal,
      })
      return response.data.results?.[0]?.id ?? null
    }

    case 'ymgal': {
      const payload = await ymgalGet<YMGalApiResponse<YMGalListData>>(
        '/open/archive/search-game',
        { mode: 'list', keyword, pageNum: 1, pageSize: 1 },
        signal,
      )
      const firstId = payload.data?.result?.[0]?.id
      return firstId ? String(firstId) : null
    }

    case 'steam': {
      const response = await axios.get<SteamStoreSearchResponse>(
        'https://store.steampowered.com/api/storesearch/',
        {
          timeout: 10_000,
          signal,
          params: { term: keyword, l: 'schinese', cc: 'CN' },
        },
      )
      const firstId = response.data.items?.[0]?.id
      return firstId && Number.isInteger(firstId) && firstId > 0 ? String(firstId) : null
    }
  }
}

/** 按数据源与外部条目 ID 获取完整游戏信息。 */
export async function fetchGameInfoByProvider(
  provider: ScanProviderId,
  id: string,
  signal?: AbortSignal,
): Promise<GameInfo | null> {
  throwIfAborted(signal)

  switch (provider) {
    case 'bangumi': {
      const response = await BGMClient.request({
        method: 'GET',
        url: `/v0/subjects/${id}`,
        signal,
      })
      return mapBGMSubjectToGameInfo(response.data as never)
    }

    case 'steamgriddb': {
      const gameId = Number(id)
      const game = (await SGDBClient.getGameById(gameId)) as SGDBGame
      throwIfAborted(signal)
      const grids = (await isPlatformEnabledOnServer('steamgriddb', 'game-cover'))
        ? ((await SGDBClient.getGridsById(gameId)) as unknown as SGDBImage[])
        : []
      throwIfAborted(signal)
      return toSGDBGameInfo(game, grids)
    }

    case 'vndb': {
      const response = await VNDBClient.request<{ results?: VndbDetailResponse[] }>({
        method: 'POST',
        url: '/vn',
        data: {
          filters: ['id', '=', id],
          fields:
            'title, alttitle, aliases, released, image.url, description, tags{name}, developers{name}, platforms, extlinks{label,url}',
          results: 1,
        },
        signal,
      })
      const entry = response.data.results?.[0]
      return entry ? toVndbGameInfo(entry) : null
    }

    case 'ymgal': {
      const gid = id.replace(/^[Gg][Aa]/, '').trim()
      const payload = await ymgalGet<YMGalApiResponse<{ game?: YMGalGame }>>(
        '/open/archive',
        { gid },
        signal,
      )
      return payload.data?.game ? toYmgalGameInfo(payload.data.game) : null
    }

    case 'steam': {
      const appId = Number(id)
      if (!Number.isInteger(appId) || appId <= 0) {
        return null
      }
      const details = await fetchSteamAppDetails(appId)
      throwIfAborted(signal)
      if (!details) {
        return null
      }
      const platforms: string[] = []
      if (details.platforms?.windows) platforms.push('Windows')
      if (details.platforms?.mac) platforms.push('macOS')
      if (details.platforms?.linux) platforms.push('Linux')

      return {
        date: details.release_date?.date?.trim() || '',
        cover: details.header_image?.trim() || '',
        summary: details.short_description?.trim() || '',
        name: details.name?.trim() || `Steam App ${appId}`,
        nameCn: details.name?.trim() || `Steam App ${appId}`,
        tags: [],
        nsfw: false,
        ailases: [],
        platforms,
        gameType: 'Steam',
        gameEngine: '',
        websites: [{ Steam: toSteamStoreUrl(appId) }],
        links: [],
        music: '',
        script: '',
        graphic: '',
        originalPainter: '',
        animationProduction: '',
        developer: (details.developers ?? []).join(', '),
        publisher: (details.publishers ?? []).join(', '),
        programmer: '',
      }
    }
  }
}
