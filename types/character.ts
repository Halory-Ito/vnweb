export type VndbCharacterListItem = {
  id: string
  name: string
  original: string
  imageUrl: string
  role: 'main' | 'primary' | 'side' | 'appears' | ''
}

export type CharacterSyncSource = string

export type CharacterSyncMode = 'merge' | 'replace'

export type CharacterMergeStrategy =
  | 'prefer_vndb'
  | 'prefer_bangumi'
  | 'prefer_bangumi_with_vndb_fallback'

export type VndbCharacterDetail = {
  localId?: number
  id: string
  name: string
  original: string
  description: string
  imageUrl: string
  bloodType: string
  height: number | null
  weight: number | null
  bust: number | null
  waist: number | null
  hips: number | null
  cup: string
  age: number | null
  birthday: [number, number] | null
  sex: [string | null, string | null] | null
  gender: [string | null, string | null] | null
}

export type CharacterRecord = {
  id: number
  gameId: number
  vndbId: string
  name: string
  original: string
  description: string
  imageUrl: string
  bloodType: string
  height: number | null
  weight: number | null
  bust: number | null
  waist: number | null
  hips: number | null
  age: number | null
  birthdayMonth: number | null
  birthdayDay: number | null
  sex: string
  gender: string
  createdAt: string
  updatedAt: string
}

export type CharacterPreviewItem = {
  id: number
  vndbId: string
  name: string
  original: string
  imageUrl: string
}

export type CharacterGameFolder = {
  gameId: number
  gameName: string
  gameNameCn: string
  gameCover: string
  gameBg: string
  nsfw: boolean
  characterCount: number
  matchedCount: number
  previewCharacters: CharacterPreviewItem[]
}

export type CharacterFoldersSort = 'count_desc' | 'name_asc' | 'recent'

export type CharacterImportCandidate = {
  gameId: number
  gameName: string
  gameNameCn: string
  gameCover: string
  characterCount: number
  bindings: Record<string, string>
}

export type CharacterImportCandidatesResponse = {
  items: CharacterImportCandidate[]
}

export type CharacterImportRequest = {
  gameId: number
  source: string
  autoSearch?: boolean
  saveImagesToLocal?: boolean
  syncMode?: CharacterSyncMode
}

export type CharacterImportResult = {
  gameId: number
  status: 'imported' | 'skipped'
  reason?: string
  externalId?: string
  total: number
  inserted: number
  updated: number
  removed?: number
}

export type CharacterFoldersResponse = {
  total?: number
  items: CharacterGameFolder[]
  summary: {
    totalGames: number
    gamesWithCharacters: number
    totalCharacters: number
  }
}

export type CharacterGameBinding = {
  provider: string
  externalId: string
}

export type CharacterFolderDetailResponse = {
  game: {
    id: number
    name: string
    nameCn: string
    cover: string
    bg: string
    nsfw: boolean
    bindings: CharacterGameBinding[]
  }
  characters: CharacterRecord[]
}

export type CharacterMutationPayload = {
  name: string
  original: string
  description: string
  imageUrl: string
  bloodType: string
  height: number | null
  weight: number | null
  bust: number | null
  waist: number | null
  hips: number | null
  age: number | null
  birthdayMonth: number | null
  birthdayDay: number | null
  sex: [string | null, string | null] | null
  gender: [string | null, string | null] | null
}
