import { NextRequest, NextResponse } from 'next/server'

import {
  buildAppSettingsResponse,
  cleanupUnusedAppIcons,
  readAppSettingsFromConfig,
} from '@/lib/server/app-settings-store'
import { updateAppConfig } from '@/lib/server/config-rw'
import { invalidateGameTrackerSettingsCache } from '@/lib/server/game-tracker'
import { invalidateIpAccessCache } from '@/lib/server/ip-access-control'
import {
  APP_NAME_MAX_LENGTH,
  hasControlCharacters,
  isSafeAppIconPath,
  isSafeDesktopIconPath,
  isValidAppPort,
  MAX_APP_PORT,
  MIN_APP_PORT,
  normalizeAppName,
  normalizeAppSettings,
} from '@/lib/settings/app-settings'
import { validateAllowedIpsArray } from '@/lib/settings/ip-allowlist'

export async function GET(req: NextRequest) {
  try {
    const data = await readAppSettingsFromConfig()
    return NextResponse.json(buildAppSettingsResponse(data, req))
  } catch (error) {
    console.error('Get app settings failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '读取通用设置失败' },
      { status: 500 },
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = (await req.json().catch(() => null)) as unknown
    if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      return NextResponse.json({ error: '无效的请求参数' }, { status: 400 })
    }

    const body = rawBody as Record<string, unknown>
    const patch: Record<string, unknown> = {}

    if ('name' in body && body.name !== undefined) {
      if (typeof body.name !== 'string' || hasControlCharacters(body.name)) {
        return NextResponse.json({ error: '软件名称格式无效' }, { status: 400 })
      }
      const trimmedName = body.name.trim()
      if (trimmedName.length > APP_NAME_MAX_LENGTH) {
        return NextResponse.json(
          { error: `软件名称最多 ${APP_NAME_MAX_LENGTH} 个字符` },
          { status: 400 },
        )
      }
      patch.name = normalizeAppName(trimmedName)
    }

    if ('port' in body && body.port !== undefined) {
      if (typeof body.port !== 'number' || !isValidAppPort(body.port)) {
        return NextResponse.json(
          { error: `端口号必须是 ${MIN_APP_PORT} 至 ${MAX_APP_PORT} 之间的整数` },
          { status: 400 },
        )
      }
      patch.port = body.port
    }

    if ('iconPath' in body && body.iconPath !== undefined) {
      if (typeof body.iconPath !== 'string') {
        return NextResponse.json({ error: '图标路径格式无效' }, { status: 400 })
      }
      const trimmedIcon = body.iconPath.trim()
      if (trimmedIcon && !isSafeAppIconPath(trimmedIcon)) {
        return NextResponse.json({ error: '图标路径无效' }, { status: 400 })
      }
      patch.iconPath = trimmedIcon
      if (!trimmedIcon) {
        patch.desktopIconPath = ''
      }
    }

    if ('desktopIconPath' in body && body.desktopIconPath !== undefined) {
      if (typeof body.desktopIconPath !== 'string') {
        return NextResponse.json({ error: '桌面图标路径格式无效' }, { status: 400 })
      }
      const trimmedDesktopIcon = body.desktopIconPath.trim()
      if (trimmedDesktopIcon && !isSafeDesktopIconPath(trimmedDesktopIcon)) {
        return NextResponse.json({ error: '桌面图标路径无效' }, { status: 400 })
      }
      patch.desktopIconPath = trimmedDesktopIcon
    }

    if ('spoilerProtection' in body && body.spoilerProtection !== undefined) {
      if (typeof body.spoilerProtection !== 'boolean') {
        return NextResponse.json({ error: '防剧透开关格式无效' }, { status: 400 })
      }
      patch.spoilerProtection = body.spoilerProtection
    }

    if ('trackActiveWindowOnly' in body && body.trackActiveWindowOnly !== undefined) {
      if (typeof body.trackActiveWindowOnly !== 'boolean') {
        return NextResponse.json({ error: '仅在游戏窗口激活时计时开关格式无效' }, { status: 400 })
      }
      patch.trackActiveWindowOnly = body.trackActiveWindowOnly
    }

    const allowAllMachines = body.allowAllMachines
    if (allowAllMachines !== undefined && typeof allowAllMachines !== 'boolean') {
      return NextResponse.json({ error: '所有机器访问开关格式无效' }, { status: 400 })
    }

    const ipLists: { allowedIps?: string[]; blockedIps?: string[] } = {}
    for (const key of ['allowedIps', 'blockedIps'] as const) {
      if (body[key] === undefined) continue
      const parsed = validateAllowedIpsArray(body[key])
      if (!parsed.ok) {
        return NextResponse.json({ error: parsed.error }, { status: 400 })
      }
      if (parsed.value.includes('*')) {
        return NextResponse.json({ error: 'IP 名单中不能单独使用 *' }, { status: 400 })
      }
      ipLists[key] = parsed.value
    }

    const next = await updateAppConfig((rawSettings) => {
      const current = normalizeAppSettings(rawSettings)
      const wasAllowingAll = current.allowedIps.includes('*')
      const restrictedAllowedIps =
        ipLists.allowedIps ?? (wasAllowingAll ? current.restrictedAllowedIps : current.allowedIps)
      return normalizeAppSettings({
        ...current,
        ...patch,
        allowedIps: (allowAllMachines ?? wasAllowingAll) ? ['*'] : restrictedAllowedIps,
        restrictedAllowedIps,
        blockedIps: ipLists.blockedIps ?? current.blockedIps,
      })
    })
    invalidateIpAccessCache()
    if ('trackActiveWindowOnly' in patch) invalidateGameTrackerSettingsCache()
    if ('iconPath' in patch || 'desktopIconPath' in patch) await cleanupUnusedAppIcons(next)

    return NextResponse.json(buildAppSettingsResponse(next, req))
  } catch (error) {
    console.error('Update app settings failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '保存通用设置失败' },
      { status: 500 },
    )
  }
}
