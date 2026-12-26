import type { GameMetadataField } from '@/lib/game-metadata-fields'
import type { GameMagpieConfig } from '@/types/magpie'

export type GameTrackingMode = 'file' | 'directory' | 'process'

export type GameDetail = {
  id: number
  date: string
  cover: string
  icon: string
  logo: string
  bg: string
  summary: string
  name: string
  nameCn: string
  tags: string[]
  nsfw: boolean
  ailases: string[]
  platforms: string[]
  gameType: string
  gameEngine: string
  music: string
  script: string
  graphic: string
  originalPainter: string
  animationProduction: string
  developer: string
  publisher: string
  programmer: string
  saveDir: string
  createdAt: string | null
  updatedAt: string | null
  exePath: string
  totalPlayTime: number
  playCount: number
  rating: number
  lastLaunchedAt: string
  playStatus: number
  isRunning: boolean
  currentSessionSeconds: number
  trackingMode: GameTrackingMode
  trackingTarget: string
  magpieConfig: GameMagpieConfig
  externalSourceIds: string
  websites: Array<{
    id: number
    name: string
    url: string
  }>
}

export type GameRuntime = {
  isRunning: boolean
  currentSessionSeconds: number
  isWindowFocused?: boolean
}

export type GameTimerRecordItem = {
  id: number
  startAt: string
  endAt: string
  durationSeconds: number
}

export type GameCardListItem = {
  id: string
  title: string
  originalTitle?: string
  searchMetadata?: Partial<Record<GameMetadataField, string>>
  tags?: string[]
  cover: string
  publishAt: string
  lastRunAt: string
  addedAt: string
  playTime: number
  rating: number
  status: number
  developer?: string
  publisher?: string
}

export type GameLibrarySortField =
  | 'name'
  | 'public_date'
  | 'last_run'
  | 'add_date'
  | 'play_time'
  | 'rating'

export type GameLibrarySortOrder = 'asc' | 'desc'

export type GameCardFilterOption = {
  value: string
  label: string
}

export type GameCardListPage = {
  items: GameCardListItem[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
  filterOptions?: {
    status: GameCardFilterOption[]
    developer: GameCardFilterOption[]
  }
}

/** 「按名称或 vndb_id 匹配本地游戏」的结果条目 */
export type GameResolveItem = {
  id: number
  name: string
  nameCn: string
  cover: string
  title: string
}

export type GameImageSearchPage = {
  page: number
  pageSize: number
}

export type GameImageSearchResult = {
  game: { id: string | number; name: string } | null
  items: GameSearchImageItem[]
  total: number
}

export type GameSearchImageItem = {
  id: string | number
  url: string
  thumb: string
  downloadFallbackUrl?: string
  width: number
  height: number
  label?: string
}

export type GameInfo = {
  date: string
  cover: string
  summary: string
  name: string
  nameCn: string
  tags: string[]
  nsfw: boolean
  ailases: string[]
  platforms: string[]
  gameType: string
  gameEngine: string
  websites: Record<string, string>[]
  links: Record<string, string>[]
  music: string
  script: string
  graphic: string
  originalPainter: string
  animationProduction: string
  developer: string
  publisher: string
  programmer: string
}

export type GameFilterState = {
  releaseDateFrom: string
  releaseDateTo: string
  playStatus: string
  developer: string
  publisher: string
  category: string
  platform: string
  tags: string
  originalPainter: string
  script: string
  music: string
  engine: string
  planning: string
}

export type GameSidebarItemProps = {
  id: string
  title: string
  icon: string
}

export type GameSidebarProps = {
  id: string
  title: string
  logoTarget?: { href: string; localOnly?: boolean }
  items: GameSidebarItemProps[]
}
export type GameStatusNames = Record<number, string>

export type GameAveragePlaytimeProvider = 'vndb' | 'hltb' | 'steam'

export type GameAveragePlaytimeItem = {
  provider: GameAveragePlaytimeProvider
  providerLabel: string
  externalId: string
  minutes: number | null
  durationText: string
  displayText: string
  detailText?: string
}

export type GameAveragePlaytimeResult = {
  items: GameAveragePlaytimeItem[]
}

export type GamePilgrimagePoint = {
  id: string
  name: string
  originalName?: string
  translatedName?: string
  image?: string
  coordinates?: [latitude: number, longitude: number]
  episode?: number
  timestampSeconds?: number
  origin?: string
  originUrl?: string
}

export type GamePilgrimageResult = {
  bangumiId: number | null
  points: GamePilgrimagePoint[]
}

export type GameImageFilters = {
  width?: number
  height?: number
  score?: number
  ratio?: string
  order?: string
  favorites?: string
  since?: string
  maxMB?: string
  category?: string
  range?: string
  color?: string
  format?: string
  motion?: string
  style?: string
  exact?: string
  seed?: string
}
