import axios from 'axios'

import type { GameSteamAchievement, GameSteamAchievements } from '@/types/game-achievement'

const STEAM_STATS_API = 'https://api.steampowered.com/ISteamUserStats'
const REQUEST_OPTIONS = { timeout: 10_000, maxRedirects: 0 }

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

async function fetchLocalizedAchievementDefinitions(appId: number, key: string) {
  const simplified = await fetchAchievementDefinitions(appId, key, 'schinese')
  if (
    !simplified ||
    !Array.from(simplified.values()).some(
      ({ displayName, description }) =>
        !hasChineseText(displayName) || (description?.trim() && !hasChineseText(description)),
    )
  ) {
    return simplified
  }

  const traditional = await fetchAchievementDefinitions(appId, key, 'tchinese').catch(() => null)
  if (!traditional?.size) return simplified

  for (const [id, definition] of simplified) {
    const fallback = traditional.get(id)
    if (!fallback) continue
    simplified.set(id, {
      ...definition,
      displayName: preferChineseText(definition.displayName, fallback.displayName),
      description: preferChineseText(definition.description, fallback.description),
    })
  }
  return simplified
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
    key ? fetchLocalizedAchievementDefinitions(appId, key) : null,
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
        unlocked === true ? definition?.icon : definition?.icongray || definition?.icon,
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

  return {
    appId,
    items,
    detailsStatus: definitions ? 'available' : key ? 'unavailable' : 'missing-key',
    globalRatesAvailable: rates !== null,
    progress: player
      ? {
          status: 'available',
          unlocked: items.filter((item) => item.unlocked).length,
          total: definitions || rates ? items.length : null,
        }
      : { status: !key ? 'missing-key' : !steamId ? 'missing-account' : 'unavailable' },
  }
}
