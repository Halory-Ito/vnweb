export type ScannerItem = {
  id: number
  directory: string
  provider: string
  progress: number
  gameCount: number
  scanMode: number
  excludeDirs: string
  downloadCharacters: boolean
  isRunning: boolean
  createdAt: string | null
  updatedAt: string | null
}

export type ScanCorrection = {
  provider: string
  mode: 'keyword' | 'externalId'
  value: string
}

export type ScanErrorItem = {
  id: number
  directory: string
  error: string
  status: number
  scannerId: number | null
  scannerDirectory: string | null
  createdAt: string | null
  updatedAt: string | null
}

export type ScanGlobalSettings = {
  excludePaths: string[]
}

export type SubdirItem = {
  name: string
  path: string
  hasExe?: boolean
}

export type SubdirListResponse = {
  executable?: string
  directory: string
  scanMode: number
  subdirs: SubdirItem[]
}

export type ScanPreviewItem = {
  id: string
  directory: string
  name: string
  cover: string
  provider: string
  externalId: string
  status: 'matched' | 'existing' | 'failed'
  error?: string
}

export type StartScanResult = {
  scannerId: number
  items: ScanPreviewItem[]
  aborted: boolean
}

export type ScanImportResult = {
  addedCount: number
  skippedCount: number
  failedCount: number
  characterCount: number
}

export type ScannerFormValues = {
  directory: string
  provider: string
  scanMode: number
  excludeDirs: string
  downloadCharacters: boolean
}
