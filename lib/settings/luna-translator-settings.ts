import { hasControlCharacters } from '@/lib/settings/app-settings'

import type { LunaTranslatorSettings } from '@/types/luna-translator'

export const DEFAULT_LUNA_TRANSLATOR_SETTINGS: LunaTranslatorSettings = {
  enabled: false,
  exePath: '',
}

export function normalizeLunaTranslatorSettings(input: unknown): LunaTranslatorSettings {
  const source =
    input && typeof input === 'object' && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {}

  const rawExePath =
    typeof source.exePath === 'string' && !hasControlCharacters(source.exePath)
      ? source.exePath.trim()
      : ''

  return {
    enabled: Boolean(source.enabled),
    exePath: rawExePath,
  }
}
