import axios from 'axios'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { linkDiscoverPage } from './_local-games'
import { fetchSteamDiscover, fetchYmgalDiscover } from './_steam-ymgal'
import { db } from '@/lib/drizzle'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'
import { BANGUMI_OFFICIAL_API_URL } from '@/lib/settings/bangumi-settings'
import { BGMClient, VNDBClient } from '@/lib/vndb-client'

const dateStringSchema = z
  .string()
  .trim()
  .refine((value) => value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value), '日期格式无效')
  .default('')

const optionalNumberSchema = z
  .string()
  .trim()
  .default('')
  .transform((value) => {
    if (!value) return undefined
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : undefined
  })

const querySchema = z.object({
  provider: z.enum(['vndb', 'bangumi', 'steam', 'ymgal']).default('vndb'),
  sort: z.enum(['rank', 'score', 'popular', 'released', 'title', 'match']).default('rank'),
  keyword: z.string().trim().max(120).default(''),
  includeNsfw: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
  tags: z.string().trim().default(''),
  metaTags: z.string().trim().default(''),
  lang: z.string().trim().max(20).default(''),
  olang: z.string().trim().max(20).default(''),
  platform: z.string().trim().max(20).default(''),
  length: z.enum(['', '1', '2', '3', '4', '5']).default(''),
  devstatus: z.enum(['', '0', '1', '2']).default(''),
  dateFrom: dateStringSchema,
  dateTo: dateStringSchema,
  minRating: optionalNumberSchema,
  maxRating: optionalNumberSchema,
  minVotes: optionalNumberSchema,
  minRank: optionalNumberSchema,
  maxRank: optionalNumberSchema,
  specials: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  freeOnly: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
})

function splitCsv(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  )
}

export type DiscoverItem = {
  id: string
  provider: 'vndb' | 'bangumi' | 'steam' | 'ymgal'
  title: string
  originalTitle: string
  cover: string
  fallbackCover?: string
  released: string
  rating: number | null
  ratingCount: number | null
  rank: number | null
  developer: string
  summary: string
  tags: string[]
  platforms: string[]
  nsfw: boolean
  externalUrl: string
}

type VndbApiItem = {
  id?: string
  title?: string
  alttitle?: string | null
  titles?: Array<{
    lang?: string | null
    title?: string | null
    official?: boolean | null
    main?: boolean | null
  }> | null
  released?: string | null
  rating?: number | null
  votecount?: number | null
  description?: string | null
  image?: { url?: string | null; sexual?: number | null; violence?: number | null } | null
  developers?: Array<{ name?: string | null }> | null
  tags?: Array<{ name?: string | null; rating?: number | null; spoiler?: number | null }> | null
  platforms?: string[] | null
}

type VndbApiResponse = {
  results?: VndbApiItem[]
  count?: number
  more?: boolean
}

type BgmApiItem = {
  id?: number
  name?: string | null
  name_cn?: string | null
  date?: string | null
  summary?: string | null
  nsfw?: boolean | null
  rank?: number | null
  score?: number | null
  rating?: { score?: number | null; total?: number | null; rank?: number | null } | null
  images?: { large?: string | null; common?: string | null; medium?: string | null } | null
  tags?: Array<{ name?: string | null }> | null
  meta_tags?: string[] | null
}

type BgmApiResponse = {
  data?: BgmApiItem[]
  total?: number
}

function resolveVndbTitles(entry: VndbApiItem): { title: string; originalTitle: string } {
  const valid = (entry.titles ?? []).filter((item) => Boolean(item.title?.trim()))
  const pick = (lang: string, officialOnly: boolean) =>
    valid
      .find(
        (item) =>
          item.lang?.toLowerCase() === lang.toLowerCase() && (!officialOnly || item.official),
      )
      ?.title?.trim() ?? ''

  const simplifiedChinese = pick('zh-Hans', true) || pick('zh-Hans', false)
  const traditionalChinese = pick('zh-Hant', true) || pick('zh-Hant', false)
  const mainTitle = valid.find((item) => item.main)?.title?.trim() ?? ''
  const originalTitle = mainTitle || entry.alttitle?.trim() || entry.title?.trim() || ''

  return {
    title: simplifiedChinese || traditionalChinese || originalTitle || entry.id || '',
    originalTitle,
  }
}

function stripVndbBbcode(text: string): string {
  return text
    .replace(/\[url=[^\]]+\](.*?)\[\/url\]/gi, '$1')
    .replace(/\[spoiler\][\s\S]*?\[\/spoiler\]/gi, '（剧透内容已隐藏）')
    .replace(/\[\/?(?:b|i|u|s|code|quote|raw)\]/gi, '')
    .trim()
}

async function fetchVndbDiscover(params: z.infer<typeof querySchema>) {
  const filters: unknown[] = []

  if (params.keyword) {
    filters.push(['search', '=', params.keyword])
  }
  for (const tagId of splitCsv(params.tags)) {
    if (/^g\d+$/.test(tagId)) {
      filters.push(['tag', '=', tagId])
    }
  }
  if (params.lang) {
    filters.push(['lang', '=', params.lang])
  }
  if (params.olang) {
    filters.push(['olang', '=', params.olang])
  }
  if (params.platform) {
    filters.push(['platform', '=', params.platform])
  }
  if (params.length) {
    filters.push(['length', '=', Number(params.length)])
  }
  if (params.devstatus) {
    filters.push(['devstatus', '=', Number(params.devstatus)])
  }
  if (params.dateFrom) {
    filters.push(['released', '>=', params.dateFrom])
  }
  if (params.dateTo) {
    filters.push(['released', '<=', params.dateTo])
  } else if (params.sort === 'released' && !params.dateFrom) {
    const today = new Date().toISOString().slice(0, 10)
    filters.push(['released', '<=', today])
    filters.push(['released', '!=', 'tba'])
  }
  if (typeof params.minRating === 'number' && params.minRating > 0) {
    filters.push(['rating', '>=', Math.round(params.minRating * 10)])
  }
  if (typeof params.minVotes === 'number' && params.minVotes > 0) {
    filters.push(['votecount', '>=', Math.round(params.minVotes)])
  }

  const sortConfig = (() => {
    if (params.sort === 'match' && params.keyword) {
      return { sort: 'searchrank', reverse: false }
    }
    if (params.sort === 'popular') {
      return { sort: 'votecount', reverse: true }
    }
    if (params.sort === 'released') {
      return { sort: 'released', reverse: true }
    }
    if (params.sort === 'title') {
      return { sort: 'title', reverse: false }
    }
    return { sort: 'rating', reverse: true }
  })()

  const payload: Record<string, unknown> = {
    fields:
      'id, title, alttitle, titles{lang, title, official, main}, released, rating, votecount, description, image{url, sexual, violence}, developers{name}, tags{name, rating, spoiler}, platforms',
    sort: sortConfig.sort,
    reverse: sortConfig.reverse,
    results: params.pageSize,
    page: params.page,
    count: true,
  }

  if (filters.length === 1) {
    payload.filters = filters[0]
  } else if (filters.length > 1) {
    payload.filters = ['and', ...filters]
  }

  const response = await VNDBClient.request<VndbApiResponse>({
    method: 'POST',
    url: '/vn',
    data: payload,
    timeout: 15000,
  })

  const rawItems = response.data.results ?? []
  const items: DiscoverItem[] = rawItems
    .filter((entry) => Boolean(entry.id && (entry.alttitle || entry.title)))
    .map((entry, index) => {
      const id = entry.id!
      const nsfw = Boolean((entry.image?.sexual ?? 0) >= 1 || (entry.image?.violence ?? 0) >= 1)
      const tags = (entry.tags ?? [])
        .filter((tag) => Boolean(tag.name) && (tag.spoiler ?? 0) === 0)
        .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
        .slice(0, 6)
        .map((tag) => tag.name!.trim())
      const developers = (entry.developers ?? [])
        .map((dev) => dev.name?.trim() ?? '')
        .filter(Boolean)

      const { title, originalTitle } = resolveVndbTitles(entry)

      return {
        id,
        provider: 'vndb' as const,
        title,
        originalTitle,
        cover: entry.image?.url?.trim() || '',
        released: entry.released?.trim() || '',
        rating:
          typeof entry.rating === 'number' ? Math.round((entry.rating / 10) * 100) / 100 : null,
        ratingCount: typeof entry.votecount === 'number' ? entry.votecount : null,
        rank:
          !params.keyword && (params.sort === 'rank' || params.sort === 'score')
            ? (params.page - 1) * params.pageSize + index + 1
            : null,
        developer: developers.join(', '),
        summary: entry.description ? stripVndbBbcode(entry.description) : '',
        tags,
        platforms: (entry.platforms ?? []).filter(Boolean),
        nsfw,
        externalUrl: `https://vndb.org/${id}`,
      }
    })
    .filter((item) => params.includeNsfw || !item.nsfw)

  const total = response.data.count ?? items.length
  return {
    items,
    total,
    hasMore: Boolean(response.data.more),
  }
}

const BGM_MAX_LIMIT = 20

async function fetchBangumiDiscover(params: z.infer<typeof querySchema>) {
  const sort = (() => {
    if (params.sort === 'match' && params.keyword) return 'match'
    if (params.sort === 'score') return 'score'
    if (params.sort === 'popular') return 'heat'
    return 'rank'
  })()

  const filter: Record<string, unknown> = {
    type: [4],
  }

  const metaTags = splitCsv(params.metaTags)
  if (metaTags.length > 0) {
    filter.meta_tags = metaTags
  }

  const tags = splitCsv(params.tags)
  if (tags.length > 0) {
    filter.tag = tags
  }

  const airDate: string[] = []
  if (params.dateFrom) airDate.push(`>=${params.dateFrom}`)
  if (params.dateTo) airDate.push(`<=${params.dateTo}`)
  if (airDate.length > 0) {
    filter.air_date = airDate
  }

  const ratingBounds: string[] = []
  if (typeof params.minRating === 'number' && params.minRating > 0) {
    ratingBounds.push(`>=${params.minRating}`)
  }
  if (typeof params.maxRating === 'number' && params.maxRating > 0) {
    ratingBounds.push(`<=${params.maxRating}`)
  }
  if (ratingBounds.length > 0) {
    filter.rating = ratingBounds
  }

  const rankBounds: string[] = []
  if (typeof params.minRank === 'number' && params.minRank > 0) {
    rankBounds.push(`>=${Math.round(params.minRank)}`)
  }
  if (typeof params.maxRank === 'number' && params.maxRank > 0) {
    rankBounds.push(`<=${Math.round(params.maxRank)}`)
  }
  if (rankBounds.length > 0) {
    filter.rank = rankBounds
  } else if (sort === 'rank' || (!params.keyword && sort === 'score')) {
    filter.rank = ['>0']
  }

  if (!params.includeNsfw) {
    filter.nsfw = false
  }

  const baseOffset = (params.page - 1) * params.pageSize
  const chunks: Array<{ offset: number; limit: number }> = []
  for (let consumed = 0; consumed < params.pageSize; consumed += BGM_MAX_LIMIT) {
    chunks.push({
      offset: baseOffset + consumed,
      limit: Math.min(BGM_MAX_LIMIT, params.pageSize - consumed),
    })
  }

  const responses = await Promise.all(
    chunks.map((chunk) =>
      BGMClient.request<BgmApiResponse>({
        method: 'POST',
        url: '/v0/search/subjects',
        params: {
          limit: chunk.limit,
          offset: chunk.offset,
        },
        data: {
          keyword: params.keyword,
          sort,
          filter,
        },
        timeout: 15000,
      }),
    ),
  )

  const seenIds = new Set<number>()
  const rawItems: BgmApiItem[] = []
  for (const response of responses) {
    for (const entry of response.data.data ?? []) {
      if (!entry.id || seenIds.has(entry.id)) continue
      seenIds.add(entry.id)
      rawItems.push(entry)
    }
  }

  const slicedRawItems = rawItems.slice(0, params.pageSize)
  const items: DiscoverItem[] = slicedRawItems
    .filter((entry) => Boolean(entry.id && (entry.name_cn || entry.name)))
    .map((entry) => {
      const id = String(entry.id!)
      const score = entry.rating?.score ?? entry.score ?? null
      const rank = entry.rating?.rank ?? entry.rank ?? null
      const tags = (entry.tags ?? [])
        .map((tag) => tag.name?.trim() ?? '')
        .filter(Boolean)
        .slice(0, 6)

      return {
        id,
        provider: 'bangumi' as const,
        title: entry.name_cn?.trim() || entry.name?.trim() || id,
        originalTitle: entry.name?.trim() || '',
        cover:
          entry.images?.large?.trim() ||
          entry.images?.common?.trim() ||
          entry.images?.medium?.trim() ||
          '',
        released: entry.date?.trim() || '',
        rating: typeof score === 'number' && score > 0 ? Math.round(score * 10) / 10 : null,
        ratingCount: typeof entry.rating?.total === 'number' ? entry.rating.total : null,
        rank: typeof rank === 'number' && rank > 0 ? rank : null,
        developer: '',
        summary: entry.summary?.trim() || '',
        tags,
        platforms: (entry.meta_tags ?? []).filter(Boolean).slice(0, 4),
        nsfw: Boolean(entry.nsfw),
        externalUrl: `https://bgm.tv/subject/${id}`,
      }
    })

  const total = responses[0]?.data.total ?? baseOffset + slicedRawItems.length
  return {
    items,
    total,
    hasMore: baseOffset + params.pageSize < total,
  }
}

function handleUpstreamError(provider: 'vndb' | 'bangumi' | 'steam' | 'ymgal', error: unknown) {
  const label =
    provider === 'vndb'
      ? 'VNDB'
      : provider === 'steam'
        ? 'Steam'
        : provider === 'ymgal'
          ? 'YMGal'
          : axios.isAxiosError(error) &&
              error.config?.baseURL &&
              error.config.baseURL !== BANGUMI_OFFICIAL_API_URL
            ? 'Bangumi 镜像'
            : 'Bangumi'

  if (!axios.isAxiosError(error)) {
    const msg =
      error instanceof Error && error.message.trim()
        ? error.message
        : `${label} 请求失败，请稍后重试`
    return NextResponse.json({ error: msg }, { status: 500 })
  }

  const status = error.response?.status
  if (status === 403) {
    return NextResponse.json({ error: `${label} 拒绝访问（403）` }, { status: 403 })
  }
  if (status === 429) {
    return NextResponse.json({ error: `${label} 请求过于频繁，请稍后重试（429）` }, { status: 429 })
  }
  if (status) {
    return NextResponse.json(
      { error: `${label} 服务异常（${status}）` },
      { status: status >= 400 && status <= 599 ? status : 502 },
    )
  }
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return NextResponse.json({ error: `${label} 请求超时，请稍后重试` }, { status: 504 })
  }
  return NextResponse.json({ error: `无法连接 ${label}，请检查网络连接` }, { status: 502 })
}

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams
  const parsed = querySchema.safeParse({
    provider: searchParams.get('provider') ?? undefined,
    sort: searchParams.get('sort') ?? undefined,
    keyword: searchParams.get('keyword') ?? undefined,
    includeNsfw: searchParams.get('includeNsfw') ?? undefined,
    page: searchParams.get('page') ?? undefined,
    pageSize: searchParams.get('pageSize') ?? undefined,
    tags: searchParams.get('tags') ?? undefined,
    metaTags: searchParams.get('metaTags') ?? undefined,
    lang: searchParams.get('lang') ?? undefined,
    olang: searchParams.get('olang') ?? undefined,
    platform: searchParams.get('platform') ?? undefined,
    length: searchParams.get('length') ?? undefined,
    devstatus: searchParams.get('devstatus') ?? undefined,
    dateFrom: searchParams.get('dateFrom') ?? undefined,
    dateTo: searchParams.get('dateTo') ?? undefined,
    minRating: searchParams.get('minRating') ?? undefined,
    maxRating: searchParams.get('maxRating') ?? undefined,
    minVotes: searchParams.get('minVotes') ?? undefined,
    minRank: searchParams.get('minRank') ?? undefined,
    maxRank: searchParams.get('maxRank') ?? undefined,
    specials: searchParams.get('specials') ?? undefined,
    freeOnly: searchParams.get('freeOnly') ?? undefined,
  })

  if (!parsed.success) {
    return NextResponse.json({ error: '检索参数无效' }, { status: 400 })
  }

  const params = parsed.data
  const enabled = await isPlatformEnabledOnServer(params.provider, 'library-import')
  if (!enabled) {
    return NextResponse.json({ error: '该平台未启用此功能' }, { status: 403 })
  }

  try {
    const result =
      params.provider === 'vndb'
        ? await fetchVndbDiscover(params)
        : params.provider === 'bangumi'
          ? await fetchBangumiDiscover(params)
          : params.provider === 'steam'
            ? await fetchSteamDiscover(params)
            : await fetchYmgalDiscover(params)

    return NextResponse.json({
      data: {
        provider: params.provider,
        page: params.page,
        pageSize: params.pageSize,
        total: result.total,
        hasMore: result.hasMore,
        items: await linkDiscoverPage(db, params.provider, result.items),
      },
    })
  } catch (error) {
    return handleUpstreamError(params.provider, error)
  }
}
