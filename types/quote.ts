export type QuoteManageItem = {
  id: number
  gameId: number
  content: string
  characterId: string
  characterName: string
  characterImage: string
  context: string
  createdAt: string | null
  updatedAt: string | null
  gameName: string
  gameNameCn: string
  gameCover: string
}

export type QuoteImportResult = {
  imported: number
  duplicates: number
  skipped: number
  issues: string[]
}
