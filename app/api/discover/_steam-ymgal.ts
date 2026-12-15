import axios from 'axios'

import { readPlatformSettings } from '@/lib/server/platform-settings'
import { getYmgalClientToken } from '@/lib/server/ymgal-auth'

import type { DiscoverItem } from './route'

const STEAM_SEARCH_URL = 'https://store.steampowered.com/search/results/'
const STEAM_MAX_LIMIT = 25
const STEAM_NSFW_TAG_IDS = new Set([12095, 6650, 9130, 5611])

type SteamSearchResponse = {
  success?: number
  results_html?: string
  total_count?: number
}

type YmgalListItem = {
  id?: number
  name?: string
  chineseName?: string
  releaseDate?: string
  orgName?: string
  mainImg?: string
  score?: string | number
  haveChinese?: boolean
}

type YmgalSearchResponse = {
  success?: boolean
  code?: number
  msg?: string
  data?: {
    result?: YmgalListItem[]
    total?: number
    hasNext?: boolean
  }
}

export type SteamYmgalQuery = {
  sort: string
  keyword: string
  includeNsfw: boolean
  page: number
  pageSize: number
  tags: string
  lang: string
  platform: string
  minVotes?: number
  specials: boolean
  freeOnly: boolean
}

function decodeHtml(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalizeSteamDate(raw: string): string {
  const cleaned = decodeHtml(raw)
  const cnMatch = cleaned.match(/^(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日$/)
  if (cnMatch) {
    const [, y, m, d] = cnMatch
    return `${y}-${m!.padStart(2, '0')}-${d!.padStart(2, '0')}`
  }
  return cleaned
}

function parseSteamRows(html: string, includeNsfw: boolean): DiscoverItem[] {
  const rowRegex = /<a\s+[^>]*class="[^"]*search_result_row[^"]*"[^>]*>[\s\S]*?<\/a>/g
  const items: DiscoverItem[] = []
  let match: RegExpExecArray | null

  while ((match = rowRegex.exec(html)) !== null) {
    const row = match[0]
    const appIdMatch = row.match(/data-ds-appid="(\d+)"/)
    if (!appIdMatch) continue
    const appId = appIdMatch[1]!

    const tagIdsMatch = row.match(/data-ds-tagids="\[([^\]]*)\]"/)
    const tagIds = tagIdsMatch
      ? tagIdsMatch[1]!
          .split(',')
          .map((value) => Number(value.trim()))
          .filter((value) => Number.isFinite(value))
      : []
    const nsfw = tagIds.some((id) => STEAM_NSFW_TAG_IDS.has(id))
    if (!includeNsfw && nsfw) continue

    const titleMatch = row.match(/<span class="title">([\s\S]*?)<\/span>/)
    const title = titleMatch ? decodeHtml(titleMatch[1]!) : ''
    if (!title) continue

    const capsuleMatch = row.match(/<div class="search_capsule"><img\s+src="([^"]+)"/)
    const capsuleUrl = capsuleMatch ? decodeHtml(capsuleMatch[1]!) : ''
    const hasContentHash = /\/apps\/\d+\/[0-9a-f]{40}\//i.test(capsuleUrl)
    const legacyLibraryCover = `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900.jpg`
    const cover = hasContentHash ? capsuleUrl : legacyLibraryCover
    const fallbackCover = hasContentHash ? '' : capsuleUrl

    const releasedMatch = row.match(/<div class="search_released[^"]*">([\s\S]*?)<\/div>/)
    const released = releasedMatch ? normalizeSteamDate(releasedMatch[1]!) : ''

    const tooltipMatch = row.match(/data-tooltip-html="([^"]+)"/)
    let rating: number | null = null
    let ratingCount: number | null = null
    let reviewLabel = ''
    if (tooltipMatch) {
      const tooltip = decodeHtml(tooltipMatch[1]!)
      reviewLabel = tooltip.split('<br>')[0]?.trim() ?? ''
      const statMatch = tooltip.match(/([\d,]+)\s*篇用户评测中有\s*(\d+)%\s*为好评/)
      if (statMatch) {
        ratingCount = Number(statMatch[1]!.replace(/,/g, ''))
        rating = Math.round((Number(statMatch[2]!) / 10) * 10) / 10
      }
    }

    const priceMatch = row.match(/<div class="discount_final_price[^"]*">([\s\S]*?)<\/div>/)
    const price = priceMatch ? decodeHtml(priceMatch[1]!) : ''

    const platforms: string[] = []
    if (row.includes('platform_img win')) platforms.push('Windows')
    if (row.includes('platform_img mac')) platforms.push('macOS')
    if (row.includes('platform_img linux')) platforms.push('Linux')

    const tags = [reviewLabel, price].filter(Boolean)

    items.push({
      id: appId,
      provider: 'steam',
      title,
      originalTitle: '',
      cover,
      fallbackCover,
      released,
      rating,
      ratingCount,
      rank: null,
      developer: tags.join(' · '),
      summary: reviewLabel
        ? `${reviewLabel}${ratingCount ? `（${ratingCount} 篇评测）` : ''}${price ? ` · ${price}` : ''}`
        : price,
      tags,
      platforms,
      nsfw,
      externalUrl: `https://store.steampowered.com/app/${appId}`,
    })
  }

  return items
}

const STEAM_MAX_FILTER_BATCHES = 8

async function requestSteamChunk(
  baseParams: Record<string, string | number>,
  start: number,
  count: number,
) {
  return axios.get<SteamSearchResponse>(STEAM_SEARCH_URL, {
    params: {
      ...baseParams,
      start,
      count,
    },
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept-Language': 'zh-CN,zh;q=0.9',
    },
    timeout: 15000,
  })
}

export async function fetchSteamDiscover(params: SteamYmgalQuery) {
  const baseParams: Record<string, string | number> = {
    category1: 998,
    infinite: 1,
    l: 'schinese',
    cc: 'CN',
  }

  if (params.keyword) {
    baseParams.term = params.keyword
  }

  if (params.sort === 'rank' || params.sort === 'score') {
    baseParams.sort_by = 'Reviews_DESC'
  } else if (params.sort === 'popular') {
    baseParams.filter = 'topsellers'
  } else if (params.sort === 'released') {
    baseParams.sort_by = 'Released_DESC'
  }

  const tagIds = params.tags
    .split(',')
    .map((item) => item.trim())
    .filter((item) => /^\d+$/.test(item))
  if (tagIds.length > 0) {
    baseParams.tags = tagIds.join(',')
  }
  if (params.lang) {
    baseParams.supportedlang = params.lang
  }
  if (params.platform) {
    baseParams.os = params.platform
  }
  if (params.specials) {
    baseParams.specials = 1
  }
  if (params.freeOnly) {
    baseParams.maxprice = 'free'
  }

  const minVotes = typeof params.minVotes === 'number' && params.minVotes > 0 ? params.minVotes : 0

  if (minVotes > 0) {
    const targetOffset = (params.page - 1) * params.pageSize
    const targetEnd = targetOffset + params.pageSize
    const seenIds = new Set<string>()
    const matched: DiscoverItem[] = []
    let rawStart = 0
    let upstreamTotal = Number.POSITIVE_INFINITY
    let batches = 0

    while (
      matched.length <= targetEnd &&
      rawStart < upstreamTotal &&
      batches < STEAM_MAX_FILTER_BATCHES
    ) {
      const waveCount = Math.min(2, STEAM_MAX_FILTER_BATCHES - batches)
      const waveStarts = Array.from(
        { length: waveCount },
        (_, i) => rawStart + i * STEAM_MAX_LIMIT,
      ).filter((start) => start < upstreamTotal)
      if (waveStarts.length === 0) break

      const responses = await Promise.all(
        waveStarts.map((start) => requestSteamChunk(baseParams, start, STEAM_MAX_LIMIT)),
      )

      batches += waveStarts.length
      rawStart += waveStarts.length * STEAM_MAX_LIMIT

      let waveHadRows = false
      for (const response of responses) {
        if (typeof response.data.total_count === 'number') {
          upstreamTotal = response.data.total_count
        }
        const parsed = parseSteamRows(response.data.results_html ?? '', params.includeNsfw)
        if (parsed.length > 0) waveHadRows = true
        for (const item of parsed) {
          if (seenIds.has(item.id)) continue
          seenIds.add(item.id)
          if (item.ratingCount !== null && item.ratingCount >= minVotes) {
            matched.push(item)
          }
        }
      }

      if (!waveHadRows) break
    }

    const sliced = matched.slice(targetOffset, targetEnd)
    const hasMore = matched.length > targetEnd
    const total = hasMore ? targetEnd + params.pageSize : matched.length
    return {
      items: sliced,
      total,
      hasMore,
    }
  }

  const baseStart = (params.page - 1) * params.pageSize
  const chunks: Array<{ start: number; count: number }> = []
  for (let consumed = 0; consumed < params.pageSize; consumed += STEAM_MAX_LIMIT) {
    chunks.push({
      start: baseStart + consumed,
      count: Math.min(STEAM_MAX_LIMIT, params.pageSize - consumed),
    })
  }

  const responses = await Promise.all(
    chunks.map((chunk) => requestSteamChunk(baseParams, chunk.start, chunk.count)),
  )

  const seenIds = new Set<string>()
  const items: DiscoverItem[] = []
  for (const response of responses) {
    const parsed = parseSteamRows(response.data.results_html ?? '', params.includeNsfw)
    for (const item of parsed) {
      if (seenIds.has(item.id)) continue
      seenIds.add(item.id)
      items.push(item)
    }
  }

  const sliced = items.slice(0, params.pageSize)
  const total = responses[0]?.data.total_count ?? baseStart + sliced.length
  return {
    items: sliced,
    total,
    hasMore: baseStart + params.pageSize < total,
  }
}

export async function fetchYmgalDiscover(params: SteamYmgalQuery) {
  const { ymgal } = await readPlatformSettings()
  const token = await getYmgalClientToken(ymgal)
  const baseUrl = ymgal.baseUrl.replace(/\/$/, '')

  const response = await axios.get<YmgalSearchResponse>(`${baseUrl}/open/archive/search-game`, {
    params: {
      mode: 'list',
      keyword: params.keyword,
      pageNum: params.page,
      pageSize: params.pageSize,
    },
    headers: {
      Accept: 'application/json;charset=utf-8',
      Authorization: `Bearer ${token}`,
      version: '1',
    },
    timeout: 15000,
  })

  if (!response.data.success) {
    throw new Error(response.data.msg || 'YMGal 检索失败')
  }

  const rawItems = response.data.data?.result ?? []
  const filtered = params.lang === 'zh' ? rawItems.filter((item) => item.haveChinese) : rawItems

  const items: DiscoverItem[] = filtered
    .filter((entry) => Boolean(entry.id && (entry.chineseName || entry.name)))
    .map((entry) => {
      const id = String(entry.id!)
      const score = Number(entry.score)
      const chineseTitle = entry.chineseName?.trim() || ''
      const originalTitle = entry.name?.trim() || ''

      return {
        id,
        provider: 'ymgal' as const,
        title: chineseTitle || originalTitle || id,
        originalTitle,
        cover: entry.mainImg?.trim() || '',
        released: entry.releaseDate?.trim() || '',
        rating: Number.isFinite(score) && score > 0 ? Math.round(score * 10) / 10 : null,
        ratingCount: null,
        rank: null,
        developer: entry.orgName?.trim() || '',
        summary: '',
        tags: entry.haveChinese ? ['有中文'] : [],
        platforms: [],
        nsfw: false,
        externalUrl: `${baseUrl}/GA${id}`,
      }
    })

  const total = response.data.data?.total ?? (params.page - 1) * params.pageSize + items.length
  return {
    items,
    total,
    hasMore: response.data.data?.hasNext ?? params.page * params.pageSize < total,
  }
}
