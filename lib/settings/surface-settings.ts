import { api } from '@/lib/request-utils'

export type SurfaceTarget = 'card' | 'button'

export type SurfaceItemSettings = {
  color: string
  opacity: number | null
  blur: number
}

export type SurfaceSettings = {
  card: SurfaceItemSettings
  button: SurfaceItemSettings
}

export type SurfaceSettingsPatch = {
  card?: Partial<SurfaceItemSettings>
  button?: Partial<SurfaceItemSettings>
}

export const SURFACE_SETTINGS_STORAGE_KEY = 'vnweb:surface-settings'
export const SURFACE_SETTINGS_EVENT = 'vnweb:surface-settings-changed'
export const MAX_SURFACE_BLUR = 40
export const DEFAULT_CUSTOM_SURFACE_OPACITY = 60

export const DEFAULT_SURFACE_ITEM_SETTINGS: SurfaceItemSettings = {
  color: '',
  opacity: null,
  blur: 0,
}

export const DEFAULT_SURFACE_SETTINGS: SurfaceSettings = {
  card: { ...DEFAULT_SURFACE_ITEM_SETTINGS },
  button: { ...DEFAULT_SURFACE_ITEM_SETTINGS },
}

const HEX_6_RE = /^#[0-9a-f]{6}$/i
const HEX_3_RE = /^#[0-9a-f]{3}$/i

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function normalizeSurfaceColor(value: unknown): string {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim().toLowerCase()
  if (!trimmed) return ''
  if (HEX_6_RE.test(trimmed)) return trimmed
  if (HEX_3_RE.test(trimmed)) {
    const [, r, g, b] = trimmed
    return `#${r}${r}${g}${g}${b}${b}`
  }
  return ''
}

function parseOptionalClampedInt(value: unknown, min: number, max: number): number | null {
  if (value === null || value === undefined || typeof value === 'boolean') return null
  if (typeof value === 'string' && !value.trim()) return null
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) return null
  return clamp(Math.round(num), min, max)
}

export function normalizeSurfaceItem(input: unknown): SurfaceItemSettings {
  const source =
    input && typeof input === 'object' && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {}

  const opacity = parseOptionalClampedInt(source.opacity, 0, 100)
  const blur = parseOptionalClampedInt(source.blur, 0, MAX_SURFACE_BLUR) ?? 0

  return {
    color: normalizeSurfaceColor(source.color),
    opacity,
    blur,
  }
}

export function normalizeSurfaceSettings(input: unknown): SurfaceSettings {
  const source =
    input && typeof input === 'object' && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {}

  return {
    card: normalizeSurfaceItem(source.card),
    button: normalizeSurfaceItem(source.button),
  }
}

export function isSurfaceItemCustomized(item: SurfaceItemSettings): boolean {
  return item.color !== '' || item.opacity !== null || item.blur > 0
}

function areSurfaceItemsEqual(a: SurfaceItemSettings, b: SurfaceItemSettings): boolean {
  return a.color === b.color && a.opacity === b.opacity && a.blur === b.blur
}

export function areSurfaceSettingsEqual(a: SurfaceSettings, b: SurfaceSettings): boolean {
  return areSurfaceItemsEqual(a.card, b.card) && areSurfaceItemsEqual(a.button, b.button)
}

export function readSurfaceSettings(): SurfaceSettings {
  if (typeof window === 'undefined') {
    return DEFAULT_SURFACE_SETTINGS
  }

  try {
    const raw = window.localStorage.getItem(SURFACE_SETTINGS_STORAGE_KEY)
    if (!raw) return DEFAULT_SURFACE_SETTINGS
    return normalizeSurfaceSettings(JSON.parse(raw))
  } catch {
    return DEFAULT_SURFACE_SETTINGS
  }
}

export function writeSurfaceSettings(settings: SurfaceSettings) {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.setItem(
      SURFACE_SETTINGS_STORAGE_KEY,
      JSON.stringify(normalizeSurfaceSettings(settings)),
    )
  } catch {
    // Ignore storage access failures.
  }
}

export function notifySurfaceSettingsChanged() {
  if (typeof window === 'undefined') {
    return
  }

  window.dispatchEvent(new Event(SURFACE_SETTINGS_EVENT))
}

function applyCardSurfaceToElement(root: HTMLElement, card: SurfaceItemSettings) {
  const hasBg = card.color !== '' || card.opacity !== null
  if (hasBg) {
    const base = card.color || 'var(--card)'
    const alpha = card.opacity ?? DEFAULT_CUSTOM_SURFACE_OPACITY
    root.style.setProperty(
      '--app-card-surface-bg',
      `color-mix(in srgb, ${base} ${alpha}%, transparent)`,
    )
    root.setAttribute('data-custom-card-bg', '')
  } else {
    root.style.removeProperty('--app-card-surface-bg')
    root.removeAttribute('data-custom-card-bg')
  }

  if (card.blur > 0) {
    root.style.setProperty('--app-card-surface-blur', `${card.blur}px`)
    root.setAttribute('data-custom-card-blur', '')
  } else {
    root.style.removeProperty('--app-card-surface-blur')
    root.removeAttribute('data-custom-card-blur')
  }
}

function applyButtonSurfaceToElement(root: HTMLElement, button: SurfaceItemSettings) {
  const hasBg = button.color !== '' || button.opacity !== null
  if (hasBg) {
    const base = button.color || 'var(--card)'
    const alpha = button.opacity ?? DEFAULT_CUSTOM_SURFACE_OPACITY
    const hoverBg =
      alpha <= 88
        ? `color-mix(in srgb, ${base} ${alpha + 12}%, transparent)`
        : `color-mix(in srgb, ${base} 88%, var(--foreground))`
    root.style.setProperty(
      '--app-button-surface-bg',
      `color-mix(in srgb, ${base} ${alpha}%, transparent)`,
    )
    root.style.setProperty('--app-button-surface-hover-bg', hoverBg)
    root.setAttribute('data-custom-button-bg', '')
  } else {
    root.style.removeProperty('--app-button-surface-bg')
    root.style.removeProperty('--app-button-surface-hover-bg')
    root.removeAttribute('data-custom-button-bg')
  }

  if (button.blur > 0) {
    root.style.setProperty('--app-button-surface-blur', `${button.blur}px`)
    root.setAttribute('data-custom-button-blur', '')
  } else {
    root.style.removeProperty('--app-button-surface-blur')
    root.removeAttribute('data-custom-button-blur')
  }
}

export function applySurfaceSettingsToDocument(settings: SurfaceSettings, root?: HTMLElement) {
  const target = root ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (!target) return

  const normalized = normalizeSurfaceSettings(settings)
  applyCardSurfaceToElement(target, normalized.card)
  applyButtonSurfaceToElement(target, normalized.button)
}

export async function getSurfaceConfigApi(): Promise<{ data: SurfaceSettings }> {
  const response = await api.request<{ data: SurfaceSettings }>({
    method: 'GET',
    url: '/settings/appearance/surface',
  })
  return response.data
}

export async function updateSurfaceConfigApi(
  data: SurfaceSettingsPatch,
): Promise<{ data: SurfaceSettings }> {
  const response = await api.request<{ data: SurfaceSettings }>({
    method: 'POST',
    url: '/settings/appearance/surface',
    data,
  })
  return response.data
}
