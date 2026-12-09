export type ScreenshotMatchMode = 'prefix' | 'subfolder'

export type GameScreenshotOverride = {
  keyword?: string
}

export type ScreenshotSettings = {
  rootDirectory: string
  matchMode: ScreenshotMatchMode
  gameOverrides: Record<string, GameScreenshotOverride>
}

export type GameScreenshotItem = {
  id: string
  name: string
  relativePath: string
  folder: string
  url: string
  size: number
  modifiedAt: string
  mtimeMs: number
}

export type GameScreenshotsResponse = {
  rootDirectory: string
  matchMode: ScreenshotMatchMode
  customKeyword: string
  matchedCandidates: string[]
  items: GameScreenshotItem[]
  total: number
  truncated: boolean
  directoryExists: boolean
}

export type UpdateGameScreenshotSettingsPayload = {
  rootDirectory?: string
  matchMode?: ScreenshotMatchMode
  customKeyword?: string
}
