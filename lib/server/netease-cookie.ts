import { readPlatformSettings } from '@/lib/server/platform-settings'

export function normalizeNeteaseCookie(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (!trimmed.includes('=') && !trimmed.includes(';')) return `MUSIC_U=${trimmed}`
  return trimmed
}

export async function resolveNeteaseCookie(
  prefer: 'enhanced' | 'meting' = 'enhanced',
): Promise<string> {
  const { enhanced, meting } = await readPlatformSettings()
  const enhancedCookie = enhanced.musicU.trim() ? `MUSIC_U=${enhanced.musicU.trim()}` : ''
  const metingCookie = normalizeNeteaseCookie(meting.neteaseCookie)
  if (prefer === 'meting') return metingCookie || enhancedCookie
  return enhancedCookie || metingCookie
}
