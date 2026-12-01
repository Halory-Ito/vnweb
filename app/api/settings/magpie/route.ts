import { NextRequest, NextResponse } from 'next/server'
import fs from 'node:fs'
import path from 'node:path'

import { updateConfigSection } from '@/lib/server/config-rw'
import { normalizeWindowsExePath, readMagpieSettingsFromConfig } from '@/lib/server/magpie-launcher'
import { hasControlCharacters } from '@/lib/settings/app-settings'
import { normalizeMagpieSettings } from '@/lib/settings/magpie-settings'

export async function GET() {
  try {
    const data = await readMagpieSettingsFromConfig()
    return NextResponse.json({ data })
  } catch (error) {
    console.error('Get Magpie settings failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '读取 Magpie 设置失败' },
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
    const current = await readMagpieSettingsFromConfig()
    const merged: Record<string, unknown> = { ...current }

    if ('enabled' in body && body.enabled !== undefined) {
      if (typeof body.enabled !== 'boolean') {
        return NextResponse.json({ error: '开关参数格式无效' }, { status: 400 })
      }
      merged.enabled = body.enabled
    }

    if ('exePath' in body && body.exePath !== undefined) {
      if (typeof body.exePath !== 'string' || hasControlCharacters(body.exePath)) {
        return NextResponse.json({ error: 'Magpie 路径格式无效' }, { status: 400 })
      }
      const normalized = normalizeWindowsExePath(body.exePath)
      if (normalized) {
        if (!path.win32.isAbsolute(normalized)) {
          return NextResponse.json(
            { error: 'Magpie 路径必须是绝对路径（例如 D:\\Tools\\Magpie\\Magpie.exe）' },
            { status: 400 },
          )
        }
        let isFile = false
        try {
          const stat = await fs.promises.stat(/*turbopackIgnore: true*/ normalized)
          isFile = stat.isFile()
        } catch {
          isFile = false
        }
        if (!isFile) {
          return NextResponse.json(
            { error: `Magpie 可执行文件不存在: ${normalized}` },
            { status: 400 },
          )
        }
      }
      merged.exePath = normalized
    }

    const next = normalizeMagpieSettings(merged)
    await updateConfigSection(['settings', 'magpie'], next)

    return NextResponse.json({ data: next })
  } catch (error) {
    console.error('Update Magpie settings failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '保存 Magpie 设置失败' },
      { status: 500 },
    )
  }
}
