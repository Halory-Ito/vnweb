import type { GamePilgrimagePoint } from '@/types/game'

export const PILGRIMAGE_NAME_OPTIONS = [
  { value: 'translated', label: '译名优先' },
  { value: 'original', label: '原文优先' },
  { value: 'bilingual', label: '双语' },
] as const

export type PilgrimageNamePreference = (typeof PILGRIMAGE_NAME_OPTIONS)[number]['value']

export function getPilgrimagePointName(
  { name, originalName, translatedName }: GamePilgrimagePoint,
  preference: PilgrimageNamePreference,
) {
  if (
    preference === 'bilingual' &&
    originalName &&
    translatedName &&
    originalName !== translatedName
  ) {
    return `${translatedName}（${originalName}）`
  }

  return preference === 'original'
    ? (originalName ?? translatedName ?? name)
    : (translatedName ?? originalName ?? name)
}

export function formatPilgrimageTimestamp(seconds: number) {
  const totalSeconds = Math.floor(seconds)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor(totalSeconds / 60) % 60
  const time = `${String(minutes).padStart(2, '0')}:${String(totalSeconds % 60).padStart(2, '0')}`

  return hours > 0 ? `${hours}:${time}` : time
}
