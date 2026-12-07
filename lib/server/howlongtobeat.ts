import axios from 'axios'

const HLTB_ORIGIN = 'https://howlongtobeat.com'
const DEFAULT_SEARCH_PATH = '/api/search/site'
const DEFAULT_INIT_PATH = '/api/search/site/init'
const REQUEST_TIMEOUT_MS = 8_000
const AUTH_CACHE_TTL_MS = 10 * 60 * 1000
const ENDPOINT_CACHE_TTL_MS = 6 * 60 * 60 * 1000
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36'

type HltbEndpointConfig = {
  initPath: string
  searchPath: string
  expiresAt: number
}

type HltbAuthState = {
  token: string
  hpKey: string
  hpVal: string
  expiresAt: number
}

type HltbRawGame = {
  game_id?: number | string
  game_name?: string
  game_alias?: string
  profile_dev?: string
  release_world?: number | string
  profile_steam?: number | string
  comp_main?: number | string
  comp_plus?: number | string
  comp_100?: number | string
  comp_all?: number | string
}

export type HltbSearchGameItem = {
  id: string
  name: string
  developer: string
  date: string
}

export type HltbPlaytimeData = {
  gameId: string
  gameName: string
  mainSeconds: number
  plusSeconds: number
  completeSeconds: number
  allSeconds: number
}

let cachedEndpoint: HltbEndpointConfig = {
  initPath: DEFAULT_INIT_PATH,
  searchPath: DEFAULT_SEARCH_PATH,
  expiresAt: 0,
}

let cachedAuth: HltbAuthState | null = null

const BASE_HEADERS = {
  'User-Agent': USER_AGENT,
  Referer: `${HLTB_ORIGIN}/`,
  Origin: HLTB_ORIGIN,
  Accept: 'application/json, text/plain, */*',
}

function toPositiveNumber(value: unknown): number {
  const num = Number(value ?? 0)
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0
}

function normalizeMatchText(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '')
    .trim()
}

function tokenizeSearchQuery(value: string): string[] {
  return value
    .normalize('NFKC')
    .replace(/[®™©]/g, '')
    .replace(/[-–—:~|/\\()[\]{}「」『』【】・·!?！？,，.。]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

function toPlaytimeData(raw: HltbRawGame): HltbPlaytimeData | null {
  const id = String(raw.game_id ?? '').trim()
  const mainSeconds = toPositiveNumber(raw.comp_main)
  const plusSeconds = toPositiveNumber(raw.comp_plus)
  const completeSeconds = toPositiveNumber(raw.comp_100)
  const allSeconds = toPositiveNumber(raw.comp_all)

  if (!id || (!mainSeconds && !plusSeconds && !completeSeconds && !allSeconds)) {
    return null
  }

  return {
    gameId: id,
    gameName: typeof raw.game_name === 'string' ? raw.game_name.trim() : '',
    mainSeconds,
    plusSeconds,
    completeSeconds,
    allSeconds,
  }
}

async function discoverHltbEndpoints(): Promise<HltbEndpointConfig | null> {
  try {
    const homeRes = await axios.get<string>(`${HLTB_ORIGIN}/`, {
      timeout: REQUEST_TIMEOUT_MS,
      responseType: 'text',
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    })
    const html = typeof homeRes.data === 'string' ? homeRes.data : ''
    const chunkPaths = Array.from(
      html.matchAll(/<script[^>]+src=["'](\/_next\/static\/chunks\/[^"']+\.js)["']/g),
    ).map((match) => match[1])

    for (const chunkPath of chunkPaths) {
      const chunkRes = await axios
        .get<string>(`${HLTB_ORIGIN}${chunkPath}`, {
          timeout: REQUEST_TIMEOUT_MS,
          responseType: 'text',
          headers: { 'User-Agent': USER_AGENT, Referer: `${HLTB_ORIGIN}/` },
        })
        .catch(() => null)
      const js = typeof chunkRes?.data === 'string' ? chunkRes.data : ''
      if (!js || !js.includes('x-auth-token')) continue

      const initMatched = js.match(/(\/api\/[a-zA-Z0-9_/-]+\/init)\?t=/)
      const searchMatched = js.match(
        /fetch\(\s*["'](\/api\/[a-zA-Z0-9_/-]+)["']\s*,\s*\{[^}]*x-auth-token/,
      )
      const searchPath =
        searchMatched?.[1] ?? initMatched?.[1]?.replace(/\/init$/, '') ?? DEFAULT_SEARCH_PATH
      const initPath = initMatched?.[1] ?? `${searchPath}/init`

      cachedEndpoint = {
        initPath,
        searchPath,
        expiresAt: Date.now() + ENDPOINT_CACHE_TTL_MS,
      }
      return cachedEndpoint
    }

    return null
  } catch {
    return null
  }
}

async function fetchHltbAuth(
  forceRefresh = false,
  allowDiscover = true,
): Promise<HltbAuthState | null> {
  if (!forceRefresh && cachedAuth && cachedAuth.expiresAt > Date.now()) {
    return cachedAuth
  }

  try {
    const res = await axios.get<{
      token?: string
      hpKey?: string
      hpVal?: string
    }>(`${HLTB_ORIGIN}${cachedEndpoint.initPath}`, {
      timeout: REQUEST_TIMEOUT_MS,
      headers: BASE_HEADERS,
      params: { t: Date.now() },
    })

    const token = typeof res.data?.token === 'string' ? res.data.token.trim() : ''
    const hpKey = typeof res.data?.hpKey === 'string' ? res.data.hpKey.trim() : ''
    const hpVal = typeof res.data?.hpVal === 'string' ? res.data.hpVal.trim() : ''
    if (!token) return null

    cachedAuth = {
      token,
      hpKey,
      hpVal,
      expiresAt: Date.now() + AUTH_CACHE_TTL_MS,
    }
    return cachedAuth
  } catch (error) {
    if (allowDiscover && axios.isAxiosError(error) && error.response?.status === 404) {
      const discovered = await discoverHltbEndpoints()
      if (discovered) {
        return fetchHltbAuth(true, false)
      }
    }
    return null
  }
}

async function queryHltbSearch(
  searchTerms: string[],
  retryAuth = true,
  allowDiscover = true,
): Promise<HltbRawGame[]> {
  if (searchTerms.length === 0) return []
  const auth = await fetchHltbAuth(!retryAuth, allowDiscover)
  if (!auth) return []

  const headers: Record<string, string> = {
    ...BASE_HEADERS,
    'Content-Type': 'application/json',
    'x-auth-token': auth.token,
  }
  if (auth.hpKey && auth.hpVal) {
    headers['x-hp-key'] = auth.hpKey
    headers['x-hp-val'] = auth.hpVal
  }

  const payload: Record<string, unknown> = {
    searchType: 'games',
    searchTerms,
    searchPage: 1,
    size: 20,
    searchOptions: {
      games: {
        userId: 0,
        platform: '',
        sortCategory: 'popular',
        rangeCategory: 'main',
        rangeTime: { min: null, max: null },
        gameplay: { perspective: '', flow: '', genre: '', difficulty: '' },
        rangeYear: { min: '', max: '' },
        year: '',
        modifier: '',
      },
      users: { sortCategory: 'postcount' },
      lists: { sortCategory: 'follows' },
      filter: '',
      sort: 0,
      randomizer: 0,
    },
    useCache: true,
  }

  if (auth.hpKey && auth.hpVal) {
    payload[auth.hpKey] = auth.hpVal
  }

  try {
    const res = await axios.post<{ data?: HltbRawGame[] }>(
      `${HLTB_ORIGIN}${cachedEndpoint.searchPath}`,
      payload,
      {
        timeout: REQUEST_TIMEOUT_MS,
        headers,
      },
    )
    return Array.isArray(res.data?.data) ? res.data.data : []
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status
      if (allowDiscover && status === 404) {
        cachedAuth = null
        const discovered = await discoverHltbEndpoints()
        if (discovered) {
          return queryHltbSearch(searchTerms, true, false)
        }
      }
      if (retryAuth && (status === 401 || status === 403)) {
        cachedAuth = null
        return queryHltbSearch(searchTerms, false, allowDiscover)
      }
    }
    return []
  }
}

function scoreNameSimilarity(query: string, candidate: string): number {
  const normA = normalizeMatchText(query)
  const normB = normalizeMatchText(candidate)
  if (!normA || !normB) return 0
  if (normA === normB) return 1

  if (normA.includes(normB) || normB.includes(normA)) {
    const ratio = Math.min(normA.length, normB.length) / Math.max(normA.length, normB.length)
    return ratio >= 0.55 ? 0.7 + ratio * 0.25 : 0
  }

  const tokensA = new Set(tokenizeSearchQuery(query).map((item) => item.toLowerCase()))
  const tokensB = new Set(tokenizeSearchQuery(candidate).map((item) => item.toLowerCase()))
  if (tokensA.size === 0 || tokensB.size === 0) return 0

  let intersection = 0
  for (const token of tokensA) {
    if (tokensB.has(token)) intersection += 1
  }
  const union = new Set([...tokensA, ...tokensB]).size
  return union > 0 ? intersection / union : 0
}

function pickBestHltbMatch(
  items: HltbRawGame[],
  queryNames: string[],
  steamAppId?: number,
): HltbPlaytimeData | null {
  if (steamAppId && steamAppId > 0) {
    const steamMatched = items.find((item) => toPositiveNumber(item.profile_steam) === steamAppId)
    if (steamMatched) {
      const parsed = toPlaytimeData(steamMatched)
      if (parsed) return parsed
    }
  }

  let bestScore = 0
  let bestMatch: HltbPlaytimeData | null = null

  for (const item of items) {
    const parsed = toPlaytimeData(item)
    if (!parsed) continue

    const targetNames = [item.game_name, ...(item.game_alias ?? '').split(',')]
      .map((name) => (typeof name === 'string' ? name.trim() : ''))
      .filter(Boolean)

    let itemBest = 0
    for (const query of queryNames) {
      for (const target of targetNames) {
        const score = scoreNameSimilarity(query, target)
        if (score > itemBest) itemBest = score
      }
    }

    if (itemBest > bestScore) {
      bestScore = itemBest
      bestMatch = parsed
    }
  }

  return bestScore >= 0.65 ? bestMatch : null
}

function extractNextDataGame(html: string): HltbRawGame | null {
  const matched = html.match(/<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i)
  if (!matched?.[1]) return null

  try {
    const parsed = JSON.parse(matched[1]) as {
      props?: {
        pageProps?: {
          game?: {
            data?: {
              game?: HltbRawGame[]
            }
          }
        }
      }
    }
    const list = parsed.props?.pageProps?.game?.data?.game
    if (Array.isArray(list) && list[0]) {
      return list[0]
    }
    return null
  } catch {
    return null
  }
}

export async function fetchHltbPlaytimeById(gameId: string): Promise<HltbPlaytimeData | null> {
  const normalizedId = gameId.trim()
  if (!/^\d+$/.test(normalizedId)) return null

  try {
    const res = await axios.get<string>(`${HLTB_ORIGIN}/game/${normalizedId}`, {
      timeout: REQUEST_TIMEOUT_MS,
      responseType: 'text',
      headers: {
        'User-Agent': USER_AGENT,
        Referer: `${HLTB_ORIGIN}/`,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    })

    const raw = extractNextDataGame(typeof res.data === 'string' ? res.data : '')
    return raw ? toPlaytimeData(raw) : null
  } catch {
    return null
  }
}

async function fetchSteamEnglishName(appId: number): Promise<string> {
  try {
    const res = await axios.get<Record<string, { success?: boolean; data?: { name?: string } }>>(
      'https://store.steampowered.com/api/appdetails',
      {
        timeout: 5_000,
        headers: { 'User-Agent': USER_AGENT },
        params: { appids: appId, l: 'english' },
      },
    )
    const entry = res.data?.[String(appId)]
    return entry?.success && typeof entry.data?.name === 'string' ? entry.data.name.trim() : ''
  } catch {
    return ''
  }
}

function buildOrderedSearchCandidates(names: string[]): string[] {
  const dedup = new Set<string>()
  const uniqueNames: string[] = []
  for (const raw of names) {
    const trimmed = raw.trim()
    if (!trimmed) continue
    const key = normalizeMatchText(trimmed)
    if (!key || dedup.has(key)) continue
    dedup.add(key)
    uniqueNames.push(trimmed)
  }

  const withLatin = uniqueNames.filter((name) => /[a-zA-Z]/.test(name))
  const withoutLatin = uniqueNames.filter((name) => !/[a-zA-Z]/.test(name))
  return [...withLatin, ...withoutLatin].slice(0, 3)
}

export async function searchHltbPlaytime(params: {
  names: string[]
  steamAppId?: number
}): Promise<HltbPlaytimeData | null> {
  const candidateNames = [...params.names]
  const hasLatinName = candidateNames.some((name) => /[a-zA-Z]/.test(name))

  if (!hasLatinName && params.steamAppId && params.steamAppId > 0) {
    const steamEnglishName = await fetchSteamEnglishName(params.steamAppId)
    if (steamEnglishName) {
      candidateNames.unshift(steamEnglishName)
    }
  }

  const queries = buildOrderedSearchCandidates(candidateNames)
  for (const query of queries) {
    const terms = tokenizeSearchQuery(query)
    if (terms.length === 0) continue

    const results = await queryHltbSearch(terms)
    const matched = pickBestHltbMatch(results, candidateNames, params.steamAppId)
    if (matched) return matched
  }

  return null
}

function formatSecondsShort(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  if (minutes <= 0) return ''
  if (minutes < 60) return `${minutes} 分钟`
  const hours = Math.round((minutes / 60) * 10) / 10
  return `${Number.isInteger(hours) ? String(hours) : hours.toFixed(1)} 小时`
}

export async function searchHltbGameList(
  keyword: string,
  offset = 0,
  limit = 10,
): Promise<{ total: number; items: HltbSearchGameItem[] }> {
  const terms = tokenizeSearchQuery(keyword)
  if (terms.length === 0) {
    return { total: 0, items: [] }
  }

  const rawItems = await queryHltbSearch(terms)
  const mapped: HltbSearchGameItem[] = []

  for (const raw of rawItems) {
    const id = String(raw.game_id ?? '').trim()
    const name = typeof raw.game_name === 'string' ? raw.game_name.trim() : ''
    if (!id || !name) continue

    const mainSeconds =
      toPositiveNumber(raw.comp_main) ||
      toPositiveNumber(raw.comp_all) ||
      toPositiveNumber(raw.comp_plus) ||
      toPositiveNumber(raw.comp_100)
    const durationText = mainSeconds > 0 ? `主线 ${formatSecondsShort(mainSeconds)}` : ''
    const dev = typeof raw.profile_dev === 'string' ? raw.profile_dev.trim() : ''
    const releaseYear = toPositiveNumber(raw.release_world)

    mapped.push({
      id,
      name,
      developer: [dev, durationText].filter(Boolean).join(' · '),
      date: releaseYear > 0 ? String(releaseYear) : '',
    })
  }

  const safeOffset = Math.max(0, offset)
  const safeLimit = Math.max(1, limit)
  return {
    total: mapped.length,
    items: mapped.slice(safeOffset, safeOffset + safeLimit),
  }
}
