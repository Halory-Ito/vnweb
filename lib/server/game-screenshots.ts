import { eq } from 'drizzle-orm'
import fs from 'node:fs/promises'
import path from 'node:path'

import { GameInfoTable, GamePlayTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { CG_ALLOWED_EXTENSIONS } from '@/lib/server/cg-storage'
import { readConfig, updateConfigSection } from '@/lib/server/config-rw'
import {
  normalizeScreenshotKeyword,
  normalizeScreenshotPath,
  normalizeScreenshotSettings,
} from '@/lib/settings/screenshot-settings'

import type {
  GameScreenshotItem,
  GameScreenshotsResponse,
  ScreenshotMatchMode,
  ScreenshotSettings,
} from '@/types/game-screenshot'

const MAX_SCAN_DEPTH = 4
const MAX_SCREENSHOT_ITEMS = 1000
const SKIPPED_DIR_NAMES = new Set([
  'node_modules',
  '__macosx',
  '$recycle.bin',
  'system volume information',
])
const GENERIC_EXE_NAMES = new Set([
  'game',
  'start',
  'launcher',
  'client',
  'main',
  'play',
  'app',
  'run',
  'setup',
  'config',
  'bgi',
  'krkr',
  'siglusengine',
  'advhd',
  'cmvs',
  'rugp',
  'retouch',
  'cs2',
  'yuris',
  'qlie',
  'majiro',
  'ethornell',
  'nscripter',
  'onscripter',
  'renpy',
  'python',
  'nw',
  'electron',
  'unity',
  'unreal',
  'age',
  'malie',
  'reallive',
  'buriko',
])

const SCREENSHOT_MIME_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.avif': 'image/avif',
}

const COMPACT_STRIP_RE = /[\s_\-—–·・:：/\\|?*<>'".,!！?？()（）[\]【】「」『』~～]+/g
const WINDOWS_ILLEGAL_RE = /[<>:"/\\|?*]+/g
const CJK_CHAR_RE = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uac00-\ud7af]/
const SUBTITLE_SPLIT_RE = /\s+[-—–~～]\s*|\s*[:：~～【(（]/

type GameMatchSource = {
  name: string
  nameCn: string
  ailases: string
  exePath: string
}

export async function readScreenshotSettings(): Promise<ScreenshotSettings> {
  const fullConfig = await readConfig()
  const settings = (fullConfig['settings'] || {}) as Record<string, unknown>
  return normalizeScreenshotSettings(settings['screenshot'])
}

export async function writeScreenshotSettings(
  next: ScreenshotSettings,
): Promise<ScreenshotSettings> {
  const normalized = normalizeScreenshotSettings(next)
  await updateConfigSection(['settings', 'screenshot'], normalized)
  return normalized
}

export function getScreenshotMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase()
  return SCREENSHOT_MIME_TYPES[ext] || 'application/octet-stream'
}

function normalizeLoose(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(WINDOWS_ILLEGAL_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalizeCompact(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(COMPACT_STRIP_RE, '')
}

function hasEnoughCandidateLength(value: string): boolean {
  const compact = normalizeCompact(value)
  if (!compact) return false
  if (CJK_CHAR_RE.test(compact)) {
    return compact.length >= 2
  }
  return compact.length >= 3
}

function endsWithAsciiLetter(value: string): boolean {
  return /[a-z]$/i.test(value)
}

function startsWithAsciiLetter(value: string): boolean {
  return /^[a-z]/i.test(value)
}

function isWordBoundaryPrefix(text: string, prefix: string): boolean {
  if (!prefix || !text.startsWith(prefix)) return false
  if (text.length === prefix.length) return true
  if (endsWithAsciiLetter(prefix)) {
    const rest = text.slice(prefix.length)
    return !startsWithAsciiLetter(rest)
  }
  return true
}

function extractMainTitle(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const match = SUBTITLE_SPLIT_RE.exec(trimmed)
  if (!match || match.index <= 0) return ''
  const head = trimmed.slice(0, match.index).trim()
  return hasEnoughCandidateLength(head) ? head : ''
}

export function buildGameScreenshotCandidates(source: GameMatchSource): string[] {
  const rawNames: string[] = []
  const push = (value: string) => {
    const trimmed = value.trim()
    if (trimmed) rawNames.push(trimmed)
  }

  push(source.nameCn)
  push(source.name)

  if (source.ailases) {
    for (const part of source.ailases.split(/[,，\n]/)) {
      push(part)
    }
  }

  if (source.exePath) {
    const normalizedExe = source.exePath.trim().replaceAll('/', '\\')
    const base = path.win32.basename(normalizedExe, path.win32.extname(normalizedExe)).trim()
    if (base && !GENERIC_EXE_NAMES.has(base.toLowerCase()) && hasEnoughCandidateLength(base)) {
      push(base)
    }
  }

  const withMainTitles: string[] = []
  for (const name of rawNames) {
    withMainTitles.push(name)
    const mainTitle = extractMainTitle(name)
    if (mainTitle) {
      withMainTitles.push(mainTitle)
    }
  }

  const seen = new Set<string>()
  const result: string[] = []
  for (const candidate of withMainTitles) {
    const compact = normalizeCompact(candidate)
    if (!compact || seen.has(compact)) continue
    seen.add(compact)
    result.push(candidate)
  }

  return result
}

function matchesPrefixSingle(
  fileStem: string,
  candidate: string,
  strictBoundary: boolean,
): boolean {
  const stemLoose = normalizeLoose(fileStem)
  const candLoose = normalizeLoose(candidate)
  if (candLoose) {
    if (
      strictBoundary ? isWordBoundaryPrefix(stemLoose, candLoose) : stemLoose.startsWith(candLoose)
    ) {
      return true
    }
  }

  const stemCompact = normalizeCompact(fileStem)
  const candCompact = normalizeCompact(candidate)
  if (candCompact) {
    if (
      strictBoundary
        ? isWordBoundaryPrefix(stemCompact, candCompact)
        : stemCompact.startsWith(candCompact)
    ) {
      return true
    }
  }

  return false
}

export function matchesScreenshotPrefix(
  fileStem: string,
  candidates: readonly string[],
  customKeyword: string,
): boolean {
  const trimmedKeyword = customKeyword.trim()
  if (trimmedKeyword) {
    return matchesPrefixSingle(fileStem, trimmedKeyword, false)
  }
  return candidates.some((candidate) => matchesPrefixSingle(fileStem, candidate, true))
}

export function matchesScreenshotSubfolder(
  folderName: string,
  candidates: readonly string[],
  customKeyword: string,
): boolean {
  const trimmedKeyword = customKeyword.trim()
  const folderLoose = normalizeLoose(folderName)
  const folderCompact = normalizeCompact(folderName)
  if (!folderCompact) return false

  if (trimmedKeyword) {
    const kwLoose = normalizeLoose(trimmedKeyword)
    const kwCompact = normalizeCompact(trimmedKeyword)
    return (
      (Boolean(kwLoose) && (folderLoose === kwLoose || folderLoose.includes(kwLoose))) ||
      (Boolean(kwCompact) && (folderCompact === kwCompact || folderCompact.includes(kwCompact)))
    )
  }

  for (const candidate of candidates) {
    const candCompact = normalizeCompact(candidate)
    const candLoose = normalizeLoose(candidate)
    if (!candCompact) continue

    if (folderCompact === candCompact || folderLoose === candLoose) {
      return true
    }
    if (hasEnoughCandidateLength(candidate) && isWordBoundaryPrefix(folderLoose, candLoose)) {
      return true
    }
    if (hasEnoughCandidateLength(candidate) && isWordBoundaryPrefix(folderCompact, candCompact)) {
      return true
    }
    if (hasEnoughCandidateLength(folderName) && isWordBoundaryPrefix(candLoose, folderLoose)) {
      return true
    }
    if (hasEnoughCandidateLength(folderName) && isWordBoundaryPrefix(candCompact, folderCompact)) {
      return true
    }
  }

  return false
}

function shouldSkipDirectory(name: string): boolean {
  if (!name || name.startsWith('.')) return true
  return SKIPPED_DIR_NAMES.has(name.toLowerCase())
}

function toPosixRelative(rootDir: string, fullPath: string): string {
  return path.relative(rootDir, fullPath).split(path.sep).join('/')
}

async function isExistingDirectory(dirPath: string): Promise<boolean> {
  if (!dirPath || !path.isAbsolute(dirPath)) return false
  try {
    const stat = await fs.stat(/*turbopackIgnore: true*/ dirPath)
    return stat.isDirectory()
  } catch {
    return false
  }
}

export async function validateScreenshotRootDirectory(directory: string): Promise<string | null> {
  const normalized = normalizeScreenshotPath(directory)
  if (!normalized) return ''
  if (!path.isAbsolute(normalized)) {
    return null
  }
  const exists = await isExistingDirectory(normalized)
  return exists ? normalized : null
}

async function getGameMatchSource(gameId: number): Promise<GameMatchSource | null> {
  const [gameRows, playRows] = await Promise.all([
    db
      .select({
        name: GameInfoTable.name,
        nameCn: GameInfoTable.nameCn,
        ailases: GameInfoTable.ailases,
      })
      .from(GameInfoTable)
      .where(eq(GameInfoTable.id, gameId))
      .limit(1),
    db
      .select({
        exePath: GamePlayTable.exePath,
      })
      .from(GamePlayTable)
      .where(eq(GamePlayTable.gameId, gameId))
      .limit(1),
  ])

  const game = gameRows[0]
  if (!game) return null

  return {
    name: game.name ?? '',
    nameCn: game.nameCn ?? '',
    ailases: game.ailases ?? '',
    exePath: playRows[0]?.exePath ?? '',
  }
}

async function collectAllImagesUnder(
  dirPath: string,
  depth: number,
  output: string[],
  state: { truncated: boolean },
) {
  if (depth > MAX_SCAN_DEPTH || output.length >= MAX_SCREENSHOT_ITEMS) {
    if (output.length >= MAX_SCREENSHOT_ITEMS) state.truncated = true
    return
  }

  let entries
  try {
    entries = await fs.readdir(/*turbopackIgnore: true*/ dirPath, { withFileTypes: true })
  } catch {
    return
  }

  for (const entry of entries) {
    if (output.length >= MAX_SCREENSHOT_ITEMS) {
      state.truncated = true
      return
    }
    const fullPath = path.join(/*turbopackIgnore: true*/ dirPath, entry.name)
    if (entry.isDirectory()) {
      if (shouldSkipDirectory(entry.name)) continue
      await collectAllImagesUnder(fullPath, depth + 1, output, state)
      continue
    }
    if (!entry.isFile()) continue
    const ext = path.extname(entry.name).toLowerCase()
    if (CG_ALLOWED_EXTENSIONS.has(ext)) {
      output.push(fullPath)
    }
  }
}

async function scanMatchingFiles(
  rootDir: string,
  matchMode: ScreenshotMatchMode,
  candidates: readonly string[],
  customKeyword: string,
): Promise<{ files: string[]; truncated: boolean }> {
  const files: string[] = []
  const state = { truncated: false }

  async function walkPrefix(currentDir: string, depth: number) {
    if (depth > MAX_SCAN_DEPTH || files.length >= MAX_SCREENSHOT_ITEMS) {
      if (files.length >= MAX_SCREENSHOT_ITEMS) state.truncated = true
      return
    }

    let entries
    try {
      entries = await fs.readdir(/*turbopackIgnore: true*/ currentDir, { withFileTypes: true })
    } catch {
      return
    }

    for (const entry of entries) {
      if (files.length >= MAX_SCREENSHOT_ITEMS) {
        state.truncated = true
        return
      }
      const fullPath = path.join(/*turbopackIgnore: true*/ currentDir, entry.name)
      if (entry.isDirectory()) {
        if (shouldSkipDirectory(entry.name)) continue
        await walkPrefix(fullPath, depth + 1)
        continue
      }
      if (!entry.isFile()) continue
      const ext = path.extname(entry.name).toLowerCase()
      if (!CG_ALLOWED_EXTENSIONS.has(ext)) continue
      const stem = path.basename(entry.name, ext)
      if (matchesScreenshotPrefix(stem, candidates, customKeyword)) {
        files.push(fullPath)
      }
    }
  }

  async function walkSubfolder(currentDir: string, depth: number) {
    if (depth > MAX_SCAN_DEPTH || files.length >= MAX_SCREENSHOT_ITEMS) {
      if (files.length >= MAX_SCREENSHOT_ITEMS) state.truncated = true
      return
    }

    let entries
    try {
      entries = await fs.readdir(/*turbopackIgnore: true*/ currentDir, { withFileTypes: true })
    } catch {
      return
    }

    for (const entry of entries) {
      if (files.length >= MAX_SCREENSHOT_ITEMS) {
        state.truncated = true
        return
      }
      if (!entry.isDirectory() || shouldSkipDirectory(entry.name)) continue
      const fullPath = path.join(/*turbopackIgnore: true*/ currentDir, entry.name)
      if (matchesScreenshotSubfolder(entry.name, candidates, customKeyword)) {
        await collectAllImagesUnder(fullPath, depth + 1, files, state)
      } else {
        await walkSubfolder(fullPath, depth + 1)
      }
    }
  }

  if (matchMode === 'prefix') {
    await walkPrefix(rootDir, 0)
  } else {
    await walkSubfolder(rootDir, 0)
  }

  return { files, truncated: state.truncated }
}

export async function getGameScreenshotsResult(
  gameId: number,
): Promise<GameScreenshotsResponse | null> {
  const source = await getGameMatchSource(gameId)
  if (!source) return null

  const settings = await readScreenshotSettings()
  const rootDirectory = settings.rootDirectory
  const matchMode = settings.matchMode
  const customKeyword = normalizeScreenshotKeyword(settings.gameOverrides[String(gameId)]?.keyword)
  const matchedCandidates = customKeyword ? [customKeyword] : buildGameScreenshotCandidates(source)

  if (!rootDirectory) {
    return {
      rootDirectory: '',
      matchMode,
      customKeyword,
      matchedCandidates,
      items: [],
      total: 0,
      truncated: false,
      directoryExists: false,
    }
  }

  const directoryExists = await isExistingDirectory(rootDirectory)
  if (!directoryExists) {
    return {
      rootDirectory,
      matchMode,
      customKeyword,
      matchedCandidates,
      items: [],
      total: 0,
      truncated: false,
      directoryExists: false,
    }
  }

  const { files, truncated } = await scanMatchingFiles(
    rootDirectory,
    matchMode,
    matchedCandidates,
    customKeyword,
  )

  const settled = await Promise.all(
    files.map(async (filePath): Promise<GameScreenshotItem | null> => {
      try {
        const stat = await fs.stat(/*turbopackIgnore: true*/ filePath)
        if (!stat.isFile()) return null
        const relativePath = toPosixRelative(rootDirectory, filePath)
        const dirPart = path.posix.dirname(relativePath)
        const folder = dirPart === '.' ? '' : dirPart
        const ext = path.extname(filePath)
        const mtimeMs = Math.trunc(stat.mtimeMs)
        return {
          id: relativePath,
          name: path.basename(filePath, ext),
          relativePath,
          folder,
          url: `/api/game/${gameId}/screenshots/file?path=${encodeURIComponent(relativePath)}&v=${mtimeMs}`,
          size: stat.size,
          modifiedAt: stat.mtime.toISOString(),
          mtimeMs,
        }
      } catch {
        return null
      }
    }),
  )

  const items = settled.filter((item): item is GameScreenshotItem => item !== null)
  items.sort((a, b) => {
    if (b.mtimeMs !== a.mtimeMs) return b.mtimeMs - a.mtimeMs
    return a.relativePath.localeCompare(b.relativePath, undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  })

  return {
    rootDirectory,
    matchMode,
    customKeyword,
    matchedCandidates,
    items,
    total: items.length,
    truncated,
    directoryExists: true,
  }
}

export async function resolveScreenshotFilePath(relativePath: string): Promise<string | null> {
  const cleaned = relativePath.trim().replaceAll('\\', '/')
  if (!cleaned || cleaned.startsWith('/') || cleaned.includes('\0') || cleaned.includes('..')) {
    return null
  }

  const settings = await readScreenshotSettings()
  const rootDirectory = settings.rootDirectory
  if (!rootDirectory || !(await isExistingDirectory(rootDirectory))) {
    return null
  }

  const segments = cleaned.split('/').filter(Boolean)
  if (segments.length === 0 || segments.some((seg) => seg === '.' || seg === '..')) {
    return null
  }

  const candidate = path.resolve(rootDirectory, ...segments)
  const ext = path.extname(candidate).toLowerCase()
  if (!CG_ALLOWED_EXTENSIONS.has(ext)) {
    return null
  }

  try {
    const [realRoot, realCandidate] = await Promise.all([
      fs.realpath(/*turbopackIgnore: true*/ rootDirectory),
      fs.realpath(/*turbopackIgnore: true*/ candidate),
    ])
    const rel = path.relative(realRoot, realCandidate)
    if (!rel || rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
      return null
    }
    const stat = await fs.stat(/*turbopackIgnore: true*/ realCandidate)
    return stat.isFile() ? realCandidate : null
  } catch {
    return null
  }
}
