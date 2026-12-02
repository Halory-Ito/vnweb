import { NextRequest, NextResponse } from 'next/server'

import {
  buildAppSettingsResponse,
  cleanupUnusedAppIcons,
  readAppSettingsFromConfig,
} from '@/lib/server/app-settings-store'
import { updateConfigSection } from '@/lib/server/config-rw'
import { setCachedAllowedIps } from '@/lib/server/ip-access-control'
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
    const current = await readAppSettingsFromConfig()
    const merged: Record<string, unknown> = { ...current }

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
      merged.name = normalizeAppName(trimmedName)
    }

    if ('port' in body && body.port !== undefined) {
      if (typeof body.port !== 'number' || !isValidAppPort(body.port)) {
        return NextResponse.json(
          { error: `端口号必须是 ${MIN_APP_PORT} 至 ${MAX_APP_PORT} 之间的整数` },
          { status: 400 },
        )
      }
      merged.port = body.port
    }

    if ('iconPath' in body && body.iconPath !== undefined) {
      if (typeof body.iconPath !== 'string') {
        return NextResponse.json({ error: '图标路径格式无效' }, { status: 400 })
      }
      const trimmedIcon = body.iconPath.trim()
      if (trimmedIcon && !isSafeAppIconPath(trimmedIcon)) {
        return NextResponse.json({ error: '图标路径无效' }, { status: 400 })
      }
      merged.iconPath = trimmedIcon
      if (!trimmedIcon) {
        merged.desktopIconPath = ''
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
      merged.desktopIconPath = trimmedDesktopIcon
    }

    if ('spoilerProtection' in body && body.spoilerProtection !== undefined) {
      if (typeof body.spoilerProtection !== 'boolean') {
        return NextResponse.json({ error: '防剧透开关格式无效' }, { status: 400 })
      }
      merged.spoilerProtection = body.spoilerProtection
    }

    if ('allowedIps' in body && body.allowedIps !== undefined) {
      const parsed = validateAllowedIpsArray(body.allowedIps)
      if (!parsed.ok) {
        return NextResponse.json({ error: parsed.error }, { status: 400 })
      }
      merged.allowedIps = parsed.value
    }

    const next = normalizeAppSettings(merged)
    await updateConfigSection(['settings', 'app'], next)
    setCachedAllowedIps(next.allowedIps)
    await cleanupUnusedAppIcons(next)

    return NextResponse.json(buildAppSettingsResponse(next, req))
  } catch (error) {
    console.error('Update app settings failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '保存通用设置失败' },
      { status: 500 },
    )
  }
}
