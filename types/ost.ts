export type OstManageItem = {
  id: number
  gameId: number
  name: string
  cover: string
  resource: string
  sourceRef?: string
  createdAt: string | null
  updatedAt: string | null
  gameName: string
  gameNameCn: string
  gameCover: string
  gameBg: string
}

export type OstSongItem = {
  id: number
  gameId: number
  ostId: number
  name: string
  url: string
  mediaType: string
  hasInlineLyrics?: boolean
  lyricsText: string
  lyricsPath: string
  createdAt?: string
  updatedAt?: string
}

export type OstSongInput = {
  name: string
  url: string
  mediaType?: string
  lyricsText?: string
  lyricsPath?: string
}

export type OstCreateAlbum = {
  name: string
  cover: string
  resource?: string
  sourceRef?: string
  songs?: OstSongInput[]
}

export type OstCatalogAlbum = {
  id: number
  gameId: number
  name: string
  cover: string
  resource: string
  gameName: string
  gameNameCn: string
}

export type OstSongCatalog = {
  items: OstSongItem[]
  albums: OstCatalogAlbum[]
}

export type UploadedOstAudio = {
  url: string
  mediaType: string
  name: string
}

export type OstSongDownloadKind = 'enhanced' | 'meting' | 'original'

export type OstSongDownloadMeta = {
  name: string
  kind: OstSongDownloadKind
  defaultValue: string
  options: Array<{ value: string; label: string }>
}
