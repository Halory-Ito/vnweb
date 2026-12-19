export type PvMetadata = {
  publishedAt?: string
  uploader?: string
  characters?: { id: string; name: string }[]
  cover?: string
  videoCover?: string
  category: string
  style: string
  year: string
  character: string
  purpose: string
  duration: number | null
}

export type PvWritePayload = {
  gameId: number
  name: string
  url: string
  metadata?: PvMetadata
}

export type PvManageItem = {
  id: number
  gameId: number
  name: string
  url: string
  createdAt: string | null
  updatedAt: string | null
  gameName: string
  gameNameCn: string
  gameCover: string
  gameBg: string
  metadata?: PvMetadata | null
}

export type PvListFilters = Pick<PvMetadata, 'style' | 'year' | 'character' | 'purpose'> & {
  source: string
}
export type PvListParams = PvListFilters & {
  keyword: string
  category: string | null
  cursor?: number
  gameId?: number
}
export type PvListPage = { items: PvManageItem[]; nextCursor: number | null; total?: number }
export type PvCategoryChange =
  | { action: 'create'; name: string }
  | { action: 'rename'; previous: string; name: string }
  | { action: 'delete'; previous: string; count: number }

export type PvListOptions = {
  categoryCounts: Record<string, number>
  categories: string[]
  uncategorized: number
  options: Record<keyof PvListFilters, string[]>
}
