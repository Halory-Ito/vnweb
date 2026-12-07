import axios from 'axios'

import {
  fetchHltbPlaytimeById,
  searchHltbPlaytime,
  type HltbPlaytimeData,
} from '@/lib/server/howlongtobeat'
import { VNDBClient } from '@/lib/vndb-client'

import type { GameAveragePlaytimeItem, GameAveragePlaytimeProvider } from '@/types/game'

const REQUEST_TIMEOUT_MS = 6_000
const SUCCESS_CACHE_TTL_MS = 30 * 60 * 1000
const EMPTY_CACHE_TTL_MS = 2 * 60 * 1000
const MAX_CACHE_ENTRIES = 500
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:144.0) Gecko/20100101 Firefox/144.0'

const VNDB_LENGTH_CATEGORY_TEXT: Record<number, string> = {
  1: '< 2 小时',
  2: '2-10 小时',
  3: '10-30 小时',
  4: '30-50 小时',
  5: '> 50 小时',
}

type CacheEntry = {
  expiresAt: number
  value: GameAveragePlaytimeItem | null
}

const playtimeCache = new Map<string, CacheEntry>()

export type ExternalSourceBinding = {
  provider: string
  externalId: string
}

export type GamePlaytimeSearchHints = {
  name?: string
  nameCn?: string
  aliases?: string[]
}

function getCached(key: string): GameAveragePlaytimeItem | null | undefined {
  const entry = playtimeCache.get(key)
  if (!entry) return undefined
  if (entry.expiresAt <= Date.now()) {
    playtimeCache.delete(key)
    return undefined
  }
  return entry.value
}

function setCached(key: string, value: GameAveragePlaytimeItem | null) {
  if (playtimeCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = playtimeCache.keys().next().value
    if (oldestKey) playtimeCache.delete(oldestKey)
  }
  playtimeCache.set(key, {
    value,
    expiresAt: Date.now() + (value ? SUCCESS_CACHE_TTL_MS : EMPTY_CACHE_TTL_MS),
  })
}

export function formatAveragePlaytimeMinutes(minutes: number): string {
  const safeMinutes = Math.max(0, Math.round(minutes))
  if (safeMinutes <= 0) return ''
  if (safeMinutes < 60) {
    return `${safeMinutes} 分钟`
  }

  const hours = Math.round((safeMinutes / 60) * 10) / 10
  const formattedHours = Number.isInteger(hours) ? String(hours) : hours.toFixed(1)
  return `${formattedHours} 小时`
}

function buildItem(
  provider: GameAveragePlaytimeProvider,
  providerLabel: string,
  externalId: string,
  minutes: number | null,
  durationText: string,
  detailText?: string,
): GameAveragePlaytimeItem {
  return {
    provider,
    providerLabel,
    externalId,
    minutes,
    durationText,
    displayText: `${durationText}（${providerLabel}）`,
    detailText,
  }
}

function normalizeHltbId(raw: string): string {
  const trimmed = raw.trim()
  if (/^\d+$/.test(trimmed)) return trimmed
  const urlMatched = trimmed.match(/\/game\/(\d+)/i)
  return urlMatched?.[1] ?? ''
}

function formatHltbItem(data: HltbPlaytimeData): GameAveragePlaytimeItem | null {
  const primarySeconds =
    data.mainSeconds || data.allSeconds || data.plusSeconds || data.completeSeconds
  if (!primarySeconds) return null

  const minutes = Math.max(1, Math.round(primarySeconds / 60))
  const durationText = formatAveragePlaytimeMinutes(minutes)
  if (!durationText) return null

  const parts: string[] = []
  if (data.mainSeconds > 0) {
    parts.push(`主线 ${formatAveragePlaytimeMinutes(Math.round(data.mainSeconds / 60))}`)
  }
  if (data.plusSeconds > 0) {
    parts.push(`主线+支线 ${formatAveragePlaytimeMinutes(Math.round(data.plusSeconds / 60))}`)
  }
  if (data.completeSeconds > 0) {
    parts.push(`完美 ${formatAveragePlaytimeMinutes(Math.round(data.completeSeconds / 60))}`)
  }

  return buildItem(
    'hltb',
    'HowLongToBeat',
    data.gameId,
    minutes,
    durationText,
    parts.length > 0 ? parts.join(' · ') : undefined,
  )
}

async function fetchHltbAveragePlaytime(params: {
  hltbId?: string
  steamAppId?: number
  hints?: GamePlaytimeSearchHints
}): Promise<GameAveragePlaytimeItem | null> {
  if (params.hltbId) {
    const cacheKey = `hltb:id:${params.hltbId}`
    const cached = getCached(cacheKey)
    if (cached !== undefined) return cached

    const data = await fetchHltbPlaytimeById(params.hltbId)
    const result = data ? formatHltbItem(data) : null
    setCached(cacheKey, result)
    return result
  }

  const names = [
    params.hints?.name ?? '',
    ...(params.hints?.aliases ?? []),
    params.hints?.nameCn ?? '',
  ]
    .map((item) => item.trim())
    .filter(Boolean)

  if (names.length === 0 && !params.steamAppId) {
    return null
  }

  const cacheKey = `hltb:search:${params.steamAppId ?? 0}:${names.slice(0, 3).join('|').toLowerCase()}`
  const cached = getCached(cacheKey)
  if (cached !== undefined) return cached

  const data = await searchHltbPlaytime({
    names,
    steamAppId: params.steamAppId,
  })
  const result = data ? formatHltbItem(data) : null
  setCached(cacheKey, result)
  return result
}

function normalizeVndbId(raw: string): string {
  const trimmed = raw.trim()
  if (/^v\d+$/i.test(trimmed)) return `v${trimmed.slice(1)}`
  if (/^\d+$/.test(trimmed)) return `v${trimmed}`
  return ''
}

function normalizeSteamAppId(raw: string): number {
  const trimmed = raw.trim()
  if (!/^\d+$/.test(trimmed)) return 0
  const parsed = Number(trimmed)
  return Number.isSafeInteger(parsed) && parsed > 0 && parsed <= 0xffffffff ? parsed : 0
}

async function fetchVndbAveragePlaytime(vnId: string): Promise<GameAveragePlaytimeItem | null> {
  const cacheKey = `vndb:${vnId}`
  const cached = getCached(cacheKey)
  if (cached !== undefined) return cached

  try {
    const res = await VNDBClient.request<{
      results?: Array<{
        length?: number | null
        length_minutes?: number | null
      }>
    }>({
      method: 'POST',
      url: '/vn',
      timeout: REQUEST_TIMEOUT_MS,
      data: {
        filters: ['id', '=', vnId],
        fields: 'length, length_minutes',
        results: 1,
      },
    })

    const entry = res.data?.results?.[0]
    let result: GameAveragePlaytimeItem | null = null

    if (
      typeof entry?.length_minutes === 'number' &&
      Number.isFinite(entry.length_minutes) &&
      entry.length_minutes > 0
    ) {
      const durationText = formatAveragePlaytimeMinutes(entry.length_minutes)
      if (durationText) {
        result = buildItem('vndb', 'VNDB', vnId, Math.round(entry.length_minutes), durationText)
      }
    } else if (typeof entry?.length === 'number' && VNDB_LENGTH_CATEGORY_TEXT[entry.length]) {
      result = buildItem('vndb', 'VNDB', vnId, null, VNDB_LENGTH_CATEGORY_TEXT[entry.length])
    }

    setCached(cacheKey, result)
    return result
  } catch {
    setCached(cacheKey, null)
    return null
  }
}

async function fetchSteamSpyAverageMinutes(appId: number): Promise<number | null> {
  try {
    const res = await axios.get<{
      average_forever?: number
      median_forever?: number
    }>('https://steamspy.com/api.php', {
      timeout: REQUEST_TIMEOUT_MS,
      headers: { 'User-Agent': USER_AGENT },
      params: {
        request: 'appdetails',
        appid: appId,
      },
    })

    const average = Number(res.data?.average_forever ?? 0)
    if (Number.isFinite(average) && average > 0) {
      return average
    }
    const median = Number(res.data?.median_forever ?? 0)
    if (Number.isFinite(median) && median > 0) {
      return median
    }
    return null
  } catch {
    return null
  }
}

function computeTrimmedMean(values: number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  if (sorted.length < 5) {
    const mid = Math.floor(sorted.length / 2)
    return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  }
  const trimCount = Math.floor(sorted.length * 0.1)
  const sliced = sorted.slice(trimCount, sorted.length - trimCount)
  const total = sliced.reduce((sum, item) => sum + item, 0)
  return total / sliced.length
}

async function fetchSteamReviewsAverageMinutes(appId: number): Promise<number | null> {
  try {
    const res = await axios.get<{
      success?: number
      reviews?: Array<{
        author?: {
          playtime_forever?: number
        }
      }>
    }>(`https://store.steampowered.com/appreviews/${appId}`, {
      timeout: REQUEST_TIMEOUT_MS,
      headers: { 'User-Agent': USER_AGENT },
      params: {
        json: 1,
        filter: 'all',
        language: 'all',
        purchase_type: 'all',
        num_per_page: 100,
      },
    })

    if (res.data?.success !== 1 || !Array.isArray(res.data.reviews)) {
      return null
    }

    const playtimes = res.data.reviews
      .map((item) => Number(item.author?.playtime_forever ?? 0))
      .filter((minutes) => Number.isFinite(minutes) && minutes > 0)

    return computeTrimmedMean(playtimes)
  } catch {
    return null
  }
}

async function fetchSteamAveragePlaytime(appId: number): Promise<GameAveragePlaytimeItem | null> {
  const cacheKey = `steam:${appId}`
  const cached = getCached(cacheKey)
  if (cached !== undefined) return cached

  let minutes = await fetchSteamSpyAverageMinutes(appId)
  if (minutes === null) {
    minutes = await fetchSteamReviewsAverageMinutes(appId)
  }

  let result: GameAveragePlaytimeItem | null = null
  if (minutes !== null && minutes > 0) {
    const durationText = formatAveragePlaytimeMinutes(minutes)
    if (durationText) {
      result = buildItem('steam', 'Steam', String(appId), Math.round(minutes), durationText)
    }
  }

  setCached(cacheKey, result)
  return result
}

export async function getGameAveragePlaytimes(
  bindings: ExternalSourceBinding[],
  hints?: GamePlaytimeSearchHints,
): Promise<GameAveragePlaytimeItem[]> {
  let vndbId = ''
  let hltbId = ''
  let steamAppId = 0

  for (const item of bindings) {
    const provider = item.provider.trim().toLowerCase()
    if (provider === 'vndb' && !vndbId) {
      vndbId = normalizeVndbId(item.externalId)
    } else if ((provider === 'hltb' || provider === 'howlongtobeat') && !hltbId) {
      hltbId = normalizeHltbId(item.externalId)
    } else if (provider === 'steam' && !steamAppId) {
      steamAppId = normalizeSteamAppId(item.externalId)
    }
  }

  const tasks: Array<Promise<GameAveragePlaytimeItem | null>> = []
  if (vndbId) tasks.push(fetchVndbAveragePlaytime(vndbId))
  if (hltbId || hints?.name || hints?.nameCn || steamAppId > 0) {
    tasks.push(
      fetchHltbAveragePlaytime({
        hltbId: hltbId || undefined,
        steamAppId: steamAppId || undefined,
        hints,
      }),
    )
  }
  if (steamAppId > 0) tasks.push(fetchSteamAveragePlaytime(steamAppId))

  if (tasks.length === 0) {
    return []
  }

  const settled = await Promise.allSettled(tasks)
  return settled
    .filter(
      (result): result is PromiseFulfilledResult<GameAveragePlaytimeItem | null> =>
        result.status === 'fulfilled',
    )
    .map((result) => result.value)
    .filter((item): item is GameAveragePlaytimeItem => item !== null)
}
