import axios from 'axios'

import type { GameSteamAchievement, GameSteamAchievements } from '@/types/game-achievement'

const STEAM_STATS_API = 'https://api.steampowered.com/ISteamUserStats'
const STEAM_STORE_APP_DETAILS_API = 'https://store.steampowered.com/api/appdetails'
const STEAM_COMMUNITY_STATS_BASE = 'https://steamcommunity.com/stats'
const STEAM_ACHIEVEMENT_ICON_BASE =
  'https://shared.fastly.steamstatic.com/community_assets/images/apps'
const REQUEST_OPTIONS = { timeout: 10_000, maxRedirects: 0 }
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36'

type SteamAchievementDefinition = {
  name: string
  displayName?: string
  description?: string
  icon?: string
  icongray?: string
  hidden?: number
}

type SteamPlayerAchievement = {
  apiname: string
  achieved: number
  unlocktime?: number
  name?: string
  description?: string
}

type CommunityAchievementItem = {
  api_name?: string
  name?: string
  description?: string
  hidden?: boolean | number
  icon_achieved?: string
  icon_unachieved?: string
}

type CommunityAchievementGroup = {
  achievements?: CommunityAchievementItem[]
}

async function fetchAchievementDefinitions(
  appId: number,
  key: string,
  language: 'schinese' | 'tchinese',
) {
  const { data } = await axios.get<{
    game?: {
      gameName?: string
      availableGameStats?: { achievements?: SteamAchievementDefinition[] }
    }
  }>(`${STEAM_STATS_API}/GetSchemaForGame/v2/`, {
    ...REQUEST_OPTIONS,
    params: { appid: appId, key, l: language },
  })
  const achievements = data.game?.availableGameStats?.achievements
  if (Array.isArray(achievements)) {
    return new Map(achievements.filter((item) => item.name).map((item) => [item.name, item]))
  }
  return data.game?.gameName ? new Map<string, SteamAchievementDefinition>() : null
}

function hasChineseText(text?: string) {
  return /\p{Script=Han}/u.test(text ?? '')
}

function preferChineseText(simplified?: string, traditional?: string) {
  return !hasChineseText(simplified) && hasChineseText(traditional) ? traditional : simplified
}

function toCommunityIconUrl(appId: number, fileName?: string) {
  const trimmed = (fileName ?? '').trim()
  if (!trimmed) return ''
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return toIconUrl(trimmed)
  }
  return `${STEAM_ACHIEVEMENT_ICON_BASE}/${appId}/${encodeURIComponent(trimmed)}`
}

function extractCommunityAchievementGroups(
  html: string,
  appId: number,
): CommunityAchievementGroup[] | null {
  const marker = `"appid":${appId},"language":`
  const escapedMarker = `\\"appid\\":${appId},\\"language\\":`
  let text = html
  let idx = text.indexOf(marker)

  if (idx === -1) {
    const escapedIdx = text.indexOf(escapedMarker)
    if (escapedIdx === -1) return null
    const start = Math.max(0, escapedIdx - 8)
    const slice = text.slice(start)
    text = slice.replace(/\\"/g, '"').replace(/\\\\/g, '\\')
    idx = text.indexOf(marker)
    if (idx === -1) return null
  }

  const groupsIdx = text.indexOf('"groups":', idx)
  if (groupsIdx === -1) return null
  const arrayStart = text.indexOf('[', groupsIdx)
  if (arrayStart === -1) return null

  let depth = 0
  let inString = false
  let escaped = false
  let arrayEnd = -1

  for (let i = arrayStart; i < text.length; i += 1) {
    const ch = text[i]
    if (inString) {
      if (escaped) {
        escaped = false
      } else if (ch === '\\') {
        escaped = true
      } else if (ch === '"') {
        inString = false
      }
      continue
    }

    if (ch === '"') {
      inString = true
    } else if (ch === '[') {
      depth += 1
    } else if (ch === ']') {
      depth -= 1
      if (depth === 0) {
        arrayEnd = i
        break
      }
    }
  }

  if (arrayEnd === -1) return null

  try {
    const parsed = JSON.parse(text.slice(arrayStart, arrayEnd + 1)) as unknown
    return Array.isArray(parsed) ? (parsed as CommunityAchievementGroup[]) : null
  } catch {
    return null
  }
}

async function fetchCommunityAchievementDefinitions(
  appId: number,
  language: 'schinese' | 'tchinese' = 'schinese',
): Promise<Map<string, SteamAchievementDefinition> | null> {
  try {
    const { data } = await axios.get<string>(
      `${STEAM_COMMUNITY_STATS_BASE}/${appId}/achievements/`,
      {
        timeout: 10_000,
        responseType: 'text',
        params: { l: language },
        headers: {
          'User-Agent': USER_AGENT,
          Cookie: `Steam_Language=${language}`,
          'Accept-Language': language === 'tchinese' ? 'zh-TW,zh;q=0.9' : 'zh-CN,zh;q=0.9',
        },
      },
    )
    if (typeof data !== 'string' || !data) return null

    const groups = extractCommunityAchievementGroups(data, appId)
    if (!groups) return null

    const map = new Map<string, SteamAchievementDefinition>()
    for (const group of groups) {
      for (const item of group.achievements ?? []) {
        const apiName = item.api_name?.trim()
        if (!apiName) continue
        map.set(apiName, {
          name: apiName,
          displayName: item.name?.trim() || apiName,
          description: item.description?.trim() || '',
          icon: toCommunityIconUrl(appId, item.icon_achieved),
          icongray: toCommunityIconUrl(appId, item.icon_unachieved || item.icon_achieved),
          hidden: item.hidden ? 1 : 0,
        })
      }
    }
    return map
  } catch {
    return null
  }
}

async function fetchLocalizedAchievementDefinitions(appId: number, key: string) {
  const simplified = key
    ? await fetchAchievementDefinitions(appId, key, 'schinese').catch(() => null)
    : null
  const primary = simplified ?? (await fetchCommunityAchievementDefinitions(appId, 'schinese'))
  if (
    !primary ||
    !primary.size ||
    !Array.from(primary.values()).some(
      ({ displayName, description }) =>
        !hasChineseText(displayName) || (description?.trim() && !hasChineseText(description)),
    )
  ) {
    return primary
  }

  const traditional = key
    ? await fetchAchievementDefinitions(appId, key, 'tchinese').catch(() => null)
    : await fetchCommunityAchievementDefinitions(appId, 'tchinese')
  if (!traditional?.size) return primary

  for (const [id, definition] of primary) {
    const fallback = traditional.get(id)
    if (!fallback) continue
    primary.set(id, {
      ...definition,
      displayName: preferChineseText(definition.displayName, fallback.displayName),
      description: preferChineseText(definition.description, fallback.description),
    })
  }
  return primary
}

async function checkStoreHasNoAchievements(appId: number): Promise<boolean> {
  try {
    const { data } = await axios.get<
      Record<string, { success?: boolean; data?: { achievements?: { total?: number } } }>
    >(STEAM_STORE_APP_DETAILS_API, {
      timeout: 8_000,
      headers: { 'User-Agent': USER_AGENT },
      params: { appids: appId, filters: 'achievements' },
    })
    const entry = data?.[String(appId)]
    if (!entry?.success) return false
    const total = Number(entry.data?.achievements?.total ?? 0)
    return !Number.isFinite(total) || total <= 0
  } catch {
    return false
  }
}

async function fetchGlobalUnlockRates(appId: number) {
  const { data } = await axios.get<{
    achievementpercentages?: { achievements?: { name: string; percent: number | string }[] }
  }>(`${STEAM_STATS_API}/GetGlobalAchievementPercentagesForApp/v2/`, {
    ...REQUEST_OPTIONS,
    params: { gameid: appId },
  })
  const achievements = data.achievementpercentages?.achievements
  if (!Array.isArray(achievements)) return null

  const rates = new Map<string, number>()
  for (const { name, percent } of achievements) {
    const rate = typeof percent === 'string' && percent.trim() ? Number(percent) : percent
    if (name && typeof rate === 'number' && Number.isFinite(rate) && rate >= 0 && rate <= 100) {
      rates.set(name, rate)
    }
  }
  return rates
}

async function fetchPlayerAchievements(appId: number, key: string, steamId: string) {
  const { data } = await axios.get<{
    playerstats?: { success?: boolean; achievements?: SteamPlayerAchievement[] }
  }>(`${STEAM_STATS_API}/GetPlayerAchievements/v1/`, {
    ...REQUEST_OPTIONS,
    params: { appid: appId, steamid: steamId, key, l: 'schinese' },
  })
  const { success, achievements } = data.playerstats ?? {}
  if (!success || !Array.isArray(achievements)) return null

  return new Map(achievements.filter((item) => item.apiname).map((item) => [item.apiname, item]))
}

function fulfilledValue<T>(result: PromiseSettledResult<T>): T | null {
  return result.status === 'fulfilled' ? result.value : null
}

function toIconUrl(value?: string) {
  if (!value || !URL.canParse(value)) return ''
  const url = new URL(value)
  if (url.username || url.password || (url.protocol !== 'http:' && url.protocol !== 'https:')) {
    return ''
  }
  url.protocol = 'https:'
  return url.href
}

export async function getSteamAchievements(
  appId: number,
  key: string,
  steamId: string,
): Promise<GameSteamAchievements> {
  const [definitionsResult, globalResult, playerResult] = await Promise.allSettled([
    fetchLocalizedAchievementDefinitions(appId, key),
    fetchGlobalUnlockRates(appId),
    key && steamId ? fetchPlayerAchievements(appId, key, steamId) : null,
  ])
  const definitions = fulfilledValue(definitionsResult)
  const rates = fulfilledValue(globalResult)
  const player = fulfilledValue(playerResult)
  const ids = definitions?.size
    ? definitions.keys()
    : new Set([...(rates?.keys() ?? []), ...(player?.keys() ?? [])])

  const items = Array.from(ids, (id): GameSteamAchievement => {
    const definition = definitions?.get(id)
    const record = player?.get(id)
    const unlocked = player ? record?.achieved === 1 : null
    const unlockTime = record?.unlocktime ?? 0

    return {
      id,
      title: definition?.displayName?.trim() || record?.name?.trim() || id,
      description: definition?.description?.trim() || record?.description?.trim() || '',
      iconUrl: toIconUrl(
        unlocked === false ? definition?.icongray || definition?.icon : definition?.icon,
      ),
      hidden: definition?.hidden === 1,
      unlocked,
      unlockedAt:
        unlocked && Number.isInteger(unlockTime) && unlockTime > 0 && unlockTime <= 0xffffffff
          ? unlockTime
          : null,
      globalUnlockRate: rates?.get(id) ?? null,
    }
  })

  const confirmedNoAchievements =
    items.length === 0 &&
    ((definitions !== null && definitions.size === 0) || (await checkStoreHasNoAchievements(appId)))

  return {
    appId,
    items,
    detailsStatus:
      definitions || confirmedNoAchievements ? 'available' : key ? 'unavailable' : 'missing-key',
    globalRatesAvailable: rates !== null || confirmedNoAchievements,
    progress: player
      ? {
          status: 'available',
          unlocked: items.filter((item) => item.unlocked).length,
          total: definitions || rates ? items.length : null,
        }
      : { status: !key ? 'missing-key' : !steamId ? 'missing-account' : 'unavailable' },
  }
}
