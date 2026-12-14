import type { TemplateStyleKey, TemplateStyleOptionsMap } from './template-options'

export type PosterAspectRatio = 'auto' | '9:16' | '3:4' | '4:3' | '16:9'

export const POSTER_ASPECT_RATIOS: ReadonlyArray<{
  value: PosterAspectRatio
  label: string
}> = [
  { value: 'auto', label: '自适应' },
  { value: '9:16', label: '9:16 竖屏' },
  { value: '3:4', label: '3:4 海报' },
  { value: '4:3', label: '4:3 横版' },
  { value: '16:9', label: '16:9 宽屏' },
]

export interface PosterLayoutMeta {
  isLandscape: boolean
  isFixedRatio: boolean
  containerStyle: React.CSSProperties
  galleryColumns: (count: number) => number
}

export function getPosterLayoutMeta(aspectRatio: PosterAspectRatio = 'auto'): PosterLayoutMeta {
  const isLandscape = aspectRatio === '16:9' || aspectRatio === '4:3'
  const isFixedRatio = aspectRatio !== 'auto'

  const styleMap: Record<PosterAspectRatio, React.CSSProperties> = {
    auto: { width: '440px' },
    '9:16': { width: '480px', height: '854px' },
    '3:4': { width: '600px', height: '800px' },
    '4:3': { width: '800px', height: '600px' },
    '16:9': { width: '960px', height: '540px' },
  }

  const galleryColumns = (count: number) => {
    if (count <= 0) return 1
    if (aspectRatio === '16:9') return Math.min(5, Math.max(3, count))
    if (aspectRatio === '4:3') return Math.min(4, Math.max(3, count))
    if (aspectRatio === '3:4') return count >= 7 ? 5 : count >= 5 ? 4 : Math.min(3, count)
    if (aspectRatio === '9:16') return count >= 7 ? 3 : Math.min(3, count)
    return Math.min(3, count)
  }

  return {
    isLandscape,
    isFixedRatio,
    containerStyle: styleMap[aspectRatio],
    galleryColumns,
  }
}

export function resolveCardRadius(cardRadius = 10) {
  const r = Math.max(0, Math.min(28, cardRadius))
  return {
    card: `${r}px`,
    cover: `${r}px`,
    small: `${Math.max(0, Math.round(r * 0.65))}px`,
  }
}

export interface TemplateGameEntry {
  title: string
  cover: string
  playtime: number
  ratio?: number
  rating?: number | null
  playCount?: number
  developer?: string
  tags?: string[]
}

export interface TemplateData {
  totalHours: number
  totalPlayCount: number
  averageRating: number
  lastPlayedDate: string
  topGames: TemplateGameEntry[]
}

export type TemplateProps<K extends TemplateStyleKey = TemplateStyleKey> = {
  backgroundColor: string
  titleColor: string
  customEyebrow?: string
  customTitle?: string
  customSubtitle?: string
  aspectRatio?: PosterAspectRatio
  cardRadius?: number
  selectedGameInfo: string[]
  gameCount: number
  year?: number
  data?: TemplateData
  styleOptions?: Partial<TemplateStyleOptionsMap[K]>
}

export function resolvePosterText(customText: string | undefined, fallback: string): string {
  const trimmed = customText?.trim()
  return trimmed ? trimmed : fallback
}

export const resolvePosterTitle = resolvePosterText

const FALLBACK_DATA: TemplateData = {
  totalHours: 128.5,
  totalPlayCount: 86,
  averageRating: 9.2,
  lastPlayedDate: '2026-12-06',
  topGames: [
    {
      title: 'WHITE ALBUM2',
      cover: '',
      playtime: 48.5,
      ratio: 37.7,
      rating: 9.8,
      developer: 'Leaf',
    },
    {
      title: 'Steins;Gate',
      cover: '',
      playtime: 36.2,
      ratio: 28.2,
      rating: 9.5,
      developer: '5pb.',
    },
    { title: 'CLANNAD', cover: '', playtime: 24.8, ratio: 19.3, rating: 9.4, developer: 'Key' },
  ],
}

export function normalizeTemplateData(data: TemplateData | undefined, gameCount: number) {
  const displayData = data || FALLBACK_DATA
  const games = displayData.topGames.slice(0, gameCount)
  const totalGameHours = games.reduce((sum, g) => sum + g.playtime, 0) || 1
  const maxGameHours = games.reduce((max, g) => Math.max(max, g.playtime), 0) || 1

  const enrichedGames = games.map((game) => {
    const computedRatio =
      typeof game.ratio === 'number' && game.ratio > 0
        ? game.ratio
        : displayData.totalHours > 0
          ? Number(((game.playtime / displayData.totalHours) * 100).toFixed(1))
          : Number(((game.playtime / totalGameHours) * 100).toFixed(1))

    return {
      ...game,
      ratio: Math.min(100, Math.max(0, computedRatio)),
      barPercent: Math.min(100, Math.max(8, Math.round((game.playtime / maxGameHours) * 100))),
    }
  })

  const tagCounts = new Map<string, number>()
  for (const g of games) {
    for (const tag of g.tags || []) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1)
    }
  }
  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([tag]) => tag)

  return {
    displayData,
    displayGames: enrichedGames,
    topTags,
  }
}

export function getAnnualRankTitle(totalHours: number): { cn: string; en: string } {
  if (totalHours >= 500) return { cn: '殿堂级巡礼者', en: 'GRAND ARCHIVIST' }
  if (totalHours >= 250) return { cn: '时空旅人', en: 'CHRONO VOYAGER' }
  if (totalHours >= 100) return { cn: '资深鉴赏家', en: 'MASTER CURATOR' }
  if (totalHours >= 40) return { cn: '星夜漫游者', en: 'NIGHT WANDERER' }
  return { cn: '初逢行者', en: 'STORY SEEKER' }
}

export function parseHex(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace('#', '').trim()
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16)
    const g = parseInt(cleaned[1] + cleaned[1], 16)
    const b = parseInt(cleaned[2] + cleaned[2], 16)
    return { r: r || 0, g: g || 0, b: b || 0 }
  }
  if (cleaned.length === 6) {
    const num = parseInt(cleaned, 16)
    if (!Number.isNaN(num)) {
      return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
    }
  }
  return { r: 26, g: 26, b: 46 }
}

export function rgba(hex: string, alpha: number): string {
  const { r, g, b } = parseHex(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function adjustBrightness(hex: string, percent: number): string {
  const { r, g, b } = parseHex(hex)
  const amt = Math.round(2.55 * percent)
  const nr = Math.max(0, Math.min(255, r + amt))
  const ng = Math.max(0, Math.min(255, g + amt))
  const nb = Math.max(0, Math.min(255, b + amt))
  return `#${((1 << 24) | (nr << 16) | (ng << 8) | nb).toString(16).slice(1)}`
}

export function mixHex(hexA: string, hexB: string, weight = 0.5): string {
  const a = parseHex(hexA)
  const b = parseHex(hexB)
  const w = Math.max(0, Math.min(1, weight))
  const r = Math.round(a.r * (1 - w) + b.r * w)
  const g = Math.round(a.g * (1 - w) + b.g * w)
  const bl = Math.round(a.b * (1 - w) + b.b * w)
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`
}

export function isLightColor(hex: string): boolean {
  const { r, g, b } = parseHex(hex)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.62
}

export function formatRank(index: number): string {
  return String(index + 1).padStart(2, '0')
}
