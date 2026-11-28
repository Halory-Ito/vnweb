export type ScannerItem = {
  id: number
  directory: string
  provider: string
  progress: number
  gameCount: number
  scanMode: number
  scanLevel: number
  excludeDirs: string
  downloadCharacters: boolean
  isRunning: boolean
  createdAt: string | null
  updatedAt: string | null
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
  hasExe: boolean
}

export type SubdirListResponse = {
  directory: string
  scanMode: number
  scanLevel: number
  subdirs: SubdirItem[]
}

export type StartScanResult = {
  scannerId: number
  scannedCount: number
  totalCount: number
  matchedCount: number
  addedCount: number
  skippedCount: number
  failedCount: number
  characterCount: number
  aborted: boolean
}

export type ScannerFormValues = {
  directory: string
  provider: string
  scanMode: number
  scanLevel: number
  excludeDirs: string
  downloadCharacters: boolean
}
