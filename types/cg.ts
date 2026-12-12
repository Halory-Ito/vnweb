export type CgCategory = 'cg' | 'scene' | 'character' | 'event' | 'other' | ''

export type CgRecord = {
  id: number
  gameId: number
  name: string
  url: string
  thumbnail: string
  category: string
  description: string
  source: string
  width: number | null
  height: number | null
  fileSize: number | null
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export type CgPreviewItem = {
  id: number
  name: string
  url: string
  thumbnail: string
  category: string
}

export type CgGameFolder = {
  gameId: number
  gameName: string
  gameNameCn: string
  gameCover: string
  gameBg: string
  nsfw: boolean
  cgCount: number
  totalFileSize: number
  matchedCount: number
  latestUpdatedAt: string
  previewCgs: CgPreviewItem[]
}

export type CgFoldersSort = 'count_desc' | 'recent' | 'name_asc'

export type CgDetailSort = 'sort_asc' | 'recent_desc' | 'name_asc' | 'resolution_desc'

export type CgFoldersResponse = {
  total?: number
  items: CgGameFolder[]
  summary: {
    totalGames: number
    gamesWithCgs: number
    totalCgs: number
  }
}

export type CgGameBinding = {
  provider: string
  externalId: string
}

export type CgFolderDetailResponse = {
  game: {
    id: number
    name: string
    nameCn: string
    cover: string
    bg: string
    nsfw: boolean
    bindings: CgGameBinding[]
  }
  cgs: CgRecord[]
}

export type CgMutationPayload = {
  name: string
  url: string
  thumbnail: string
  category: string
  description: string
  source: string
  sortOrder: number
}

export type CgUrlItemInput = {
  url: string
  thumbnail?: string
  name?: string
  category?: string
  description?: string
  source?: string
  width?: number | null
  height?: number | null
}

export type CgUploadResult = {
  items: CgRecord[]
  inserted: number
  skipped: number
  failed: number
}

export type CgImportDirectoryRequest = {
  gameId: number
  directory: string
  recursive?: boolean
  category?: string
  source?: string
}

export type CgImportDirectoryResult = {
  total: number
  inserted: number
  skipped: number
  failed: number
  truncated: boolean
}

export type CgLocalizeResult = {
  total: number
  localized: number
  skipped: number
  failed: number
}
