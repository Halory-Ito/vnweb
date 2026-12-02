import { NextRequest, NextResponse } from 'next/server'

import { readConfig, updateConfigSection } from '@/lib/server/config-rw'
import {
  MAX_SURFACE_BLUR,
  normalizeSurfaceColor,
  normalizeSurfaceSettings,
  type SurfaceItemSettings,
  type SurfaceSettings,
} from '@/lib/settings/surface-settings'

async function readSurfaceSettingsFromConfig(): Promise<SurfaceSettings> {
  const fullConfig = await readConfig()
  const settings = (fullConfig['settings'] || {}) as Record<string, unknown>
  const appearance = (settings['appearance'] || {}) as Record<string, unknown>
  return normalizeSurfaceSettings(appearance['surface'])
}

function validateAndMergeSurfacePatch(
  current: SurfaceItemSettings,
  rawPatch: unknown,
): { ok: true; value: SurfaceItemSettings } | { ok: false; error: string } {
  if (!rawPatch || typeof rawPatch !== 'object' || Array.isArray(rawPatch)) {
    return { ok: false, error: '无效的组件外观配置参数' }
  }

  const patch = rawPatch as Record<string, unknown>
  const merged: SurfaceItemSettings = { ...current }

  if ('color' in patch && patch.color !== undefined) {
    if (typeof patch.color !== 'string') {
      return { ok: false, error: '背景颜色格式无效' }
    }
    const trimmed = patch.color.trim()
    if (trimmed) {
      const normalizedColor = normalizeSurfaceColor(trimmed)
      if (!normalizedColor) {
        return { ok: false, error: '背景颜色必须是有效的十六进制颜色值' }
      }
      merged.color = normalizedColor
    } else {
      merged.color = ''
    }
  }

  if ('opacity' in patch && patch.opacity !== undefined) {
    if (patch.opacity === null) {
      merged.opacity = null
    } else if (typeof patch.opacity === 'number' && Number.isFinite(patch.opacity)) {
      merged.opacity = Math.min(100, Math.max(0, Math.round(patch.opacity)))
    } else {
      return { ok: false, error: '透明度格式无效' }
    }
  }

  if ('blur' in patch && patch.blur !== undefined) {
    if (typeof patch.blur !== 'number' || !Number.isFinite(patch.blur)) {
      return { ok: false, error: '模糊度格式无效' }
    }
    merged.blur = Math.min(MAX_SURFACE_BLUR, Math.max(0, Math.round(patch.blur)))
  }

  return { ok: true, value: merged }
}

export async function GET(_req: NextRequest) {
  try {
    const settings = await readSurfaceSettingsFromConfig()
    return NextResponse.json({ data: settings })
  } catch (error) {
    console.error('Get surface settings failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '获取卡片与按钮外观设置失败' },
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
    const current = await readSurfaceSettingsFromConfig()
    let nextCard = current.card
    let nextButton = current.button

    if ('card' in body && body.card !== undefined) {
      const result = validateAndMergeSurfacePatch(current.card, body.card)
      if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: 400 })
      }
      nextCard = result.value
    }

    if ('button' in body && body.button !== undefined) {
      const result = validateAndMergeSurfacePatch(current.button, body.button)
      if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: 400 })
      }
      nextButton = result.value
    }

    const next = normalizeSurfaceSettings({
      card: nextCard,
      button: nextButton,
    })

    await updateConfigSection(['settings', 'appearance', 'surface'], next)
    return NextResponse.json({ data: next })
  } catch (error) {
    console.error('Update surface settings failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '更新卡片与按钮外观设置失败' },
      { status: 500 },
    )
  }
}
