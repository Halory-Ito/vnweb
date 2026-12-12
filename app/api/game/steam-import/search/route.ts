import { NextRequest, NextResponse } from 'next/server'

import {
  fetchOwnedGames,
  getImportedSteamAppIdSet,
  getSteamApiKey,
  isValidSteamUid,
  normalizeSteamId,
  toSteamCoverUrl,
  toSteamIconUrl,
  toSteamLogoUrl,
} from '../_shared'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'

export const maxDuration = 300

const searchSteamOwnedGames = async (req: NextRequest) => {
  if (!(await isPlatformEnabledOnServer('steam', 'library-import')))
    return Response.json({ error: '该平台的游戏库导入未启用' }, { status: 403 })

  try {
    const body = (await req.json().catch(() => ({}))) as { steamId?: string }
    const steamId = normalizeSteamId(body.steamId)

    if (!isValidSteamUid(steamId)) {
      return NextResponse.json({ error: '请输入有效的 Steam UID（17 位数字）' }, { status: 400 })
    }

    const steamApiKey = await getSteamApiKey()
    if (!steamApiKey) {
      return NextResponse.json({ error: '请在平台设置中配置 Steam API Key' }, { status: 500 })
    }

    const ownedGames = await fetchOwnedGames(steamId, steamApiKey)
    const importedAppIdSet = await getImportedSteamAppIdSet()

    const items = ownedGames
      .map((item) => {
        const appId = Number(item.appid)
        if (!Number.isInteger(appId) || appId <= 0) {
          return null
        }

        return {
          appid: appId,
          name: (item.name || '').trim() || `Steam App ${appId}`,
          playtimeMinutes: Math.max(0, Number(item.playtime_forever ?? 0)),
          coverUrl: toSteamCoverUrl(appId),
          iconUrl: toSteamIconUrl(appId, item.img_icon_url),
          logoUrl: toSteamLogoUrl(appId, item.img_logo_url),
          alreadyImported: importedAppIdSet.has(appId),
        }
      })
      .filter(
        (
          item,
        ): item is {
          appid: number
          name: string
          playtimeMinutes: number
          coverUrl: string
          iconUrl: string
          logoUrl: string
          alreadyImported: boolean
        } => item !== null,
      )

    return NextResponse.json({
      data: {
        total: items.length,
        items,
      },
    })
  } catch (error) {
    console.error('Search Steam owned games failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || 'Steam 搜索失败' },
      { status: 500 },
    )
  }
}

export { searchSteamOwnedGames as POST }
