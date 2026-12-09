import { hasControlCharacters } from '@/lib/settings/app-settings'

import type {
  GameScreenshotOverride,
  ScreenshotMatchMode,
  ScreenshotSettings,
} from '@/types/game-screenshot'

export const DEFAULT_SCREENSHOT_SETTINGS: ScreenshotSettings = {
  rootDirectory: '',
  matchMode: 'subfolder',
  gameOverrides: {},
}

export const SCREENSHOT_MATCH_MODE_OPTIONS: ReadonlyArray<{
  value: ScreenshotMatchMode
  label: string
}> = [
  { value: 'subfolder', label: '子文件夹名称' },
  { value: 'prefix', label: '图片名前缀' },
]

export function isScreenshotMatchMode(value: unknown): value is ScreenshotMatchMode {
  return value === 'prefix' || value === 'subfolder'
}

export function normalizeScreenshotPath(value: unknown): string {
  if (typeof value !== 'string' || hasControlCharacters(value)) return ''
  return value.trim()
}

export function normalizeScreenshotKeyword(value: unknown): string {
  if (typeof value !== 'string' || hasControlCharacters(value)) return ''
  return value.trim().slice(0, 120)
}

function normalizeGameOverrides(input: unknown): Record<string, GameScreenshotOverride> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {}
  }

  const overrides: Record<string, GameScreenshotOverride> = {}
  for (const [rawKey, rawValue] of Object.entries(input as Record<string, unknown>)) {
    const gameId = Number(rawKey)
    if (!Number.isInteger(gameId) || gameId <= 0) continue
    if (!rawValue || typeof rawValue !== 'object' || Array.isArray(rawValue)) continue

    const record = rawValue as Record<string, unknown>
    const keyword = normalizeScreenshotKeyword(record.keyword)
    if (keyword) {
      overrides[String(gameId)] = { keyword }
    }
  }

  return overrides
}

export function normalizeScreenshotSettings(input: unknown): ScreenshotSettings {
  const source =
    input && typeof input === 'object' && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {}

  return {
    rootDirectory: normalizeScreenshotPath(source.rootDirectory),
    matchMode: isScreenshotMatchMode(source.matchMode)
      ? source.matchMode
      : DEFAULT_SCREENSHOT_SETTINGS.matchMode,
    gameOverrides: normalizeGameOverrides(source.gameOverrides),
  }
}
