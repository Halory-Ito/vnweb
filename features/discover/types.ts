export type DiscoverProvider = 'vndb' | 'bangumi' | 'steam' | 'ymgal'

export type DiscoverSort = 'rank' | 'score' | 'popular' | 'released' | 'title' | 'match'

export type DiscoverTagOption = {
  id: string
  name: string
  category?: string
}

export type DiscoverFilters = {
  tags: DiscoverTagOption[]
  metaTags: string[]
  lang: string
  olang: string
  platform: string
  length: string
  devstatus: string
  dateFrom: string
  dateTo: string
  minRating: string
  maxRating: string
  minVotes: string
  minRank: string
  maxRank: string
  specials: boolean
  freeOnly: boolean
}

export type DiscoverItem = {
  id: string
  provider: DiscoverProvider
  title: string
  originalTitle: string
  cover: string
  fallbackCover?: string
  released: string
  rating: number | null
  ratingCount: number | null
  rank: number | null
  developer: string
  summary: string
  tags: string[]
  platforms: string[]
  nsfw: boolean
  externalUrl: string
  localGameId: number | null
}

export type DiscoverQueryParams = {
  provider: DiscoverProvider
  sort: DiscoverSort
  keyword: string
  includeNsfw: boolean
  page: number
  pageSize?: number
  filters: DiscoverFilters
}

export type DiscoverResponse = {
  provider: DiscoverProvider
  page: number
  pageSize: number
  total: number
  hasMore: boolean
  items: DiscoverItem[]
}
