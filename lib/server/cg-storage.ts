import axios from 'axios'
import { eq, inArray, or } from 'drizzle-orm'
import { imageSize } from 'image-size'
import { createHash, randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

import { CGTable, GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getAssetsDir, getLegacyPublicAssetsDir } from '@/lib/server/runtime-paths.mjs'

import type { CgRecord } from '@/types/cg'

export const MAX_CG_FILE_BYTES = 30 * 1024 * 1024
export const MAX_DIRECTORY_IMPORT_FILES = 500
export const CG_ALLOWED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.bmp',
  '.avif',
])

const IMAGE_SIZE_TYPE_TO_EXT: Record<string, string> = {
  png: 'png',
  jpg: 'jpg',
  jpeg: 'jpg',
  webp: 'webp',
  gif: 'gif',
  bmp: 'bmp',
  avif: 'avif',
}

const CONTENT_TYPE_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/x-ms-bmp': 'bmp',
  'image/avif': 'avif',
}

const LOCAL_CG_ASSET_RE = /^\/assets\/cg\/(\d+)\/([^/]+)$/
const REMOTE_DOWNLOAD_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

export const CG_CATEGORY_LABEL_MAP: Record<string, string> = {
  cg: '事件 CG',
  scene: '场景',
  character: '立绘',
  event: '特典宣传',
  other: '其他',
}

export function getCgCategoryLabelServer(category: string): string {
  const normalized = category.trim().toLowerCase()
  return CG_CATEGORY_LABEL_MAP[normalized] ?? category.trim()
}

const toTrimmedString = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

const toIntOrDefault = (value: unknown, fallback = 0) => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }
  const num = Number(value)
  return Number.isFinite(num) ? Math.trunc(num) : fallback
}

export function isValidCgUrl(raw: string): boolean {
  const trimmed = raw.trim()
  if (!trimmed) {
    return false
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return URL.canParse(trimmed)
  }
  if (trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..') && !trimmed.includes('\\')
  }
  return false
}

export function normalizeCgRecord(row: typeof CGTable.$inferSelect): CgRecord {
  return {
    id: row.id,
    gameId: row.gameId,
    name: row.name ?? '',
    url: row.url,
    thumbnail: row.thumbnail ?? '',
    category: row.category ?? '',
    description: row.description ?? '',
    source: row.source ?? '',
    width: row.width ?? null,
    height: row.height ?? null,
    fileSize: row.fileSize ?? null,
    sortOrder: row.sortOrder ?? 0,
    createdAt: row.createdAt ?? '',
    updatedAt: row.updatedAt ?? '',
  }
}

export function buildCgUpdateFields(payload: Record<string, unknown>) {
  return {
    name: toTrimmedString(payload.name),
    url: toTrimmedString(payload.url),
    thumbnail: toTrimmedString(payload.thumbnail),
    category: toTrimmedString(payload.category),
    description: toTrimmedString(payload.description),
    source: toTrimmedString(payload.source),
    sortOrder: toIntOrDefault(payload.sortOrder, 0),
  }
}

export function detectCgImageInfo(buffer: Buffer): {
  width: number | null
  height: number | null
  type: string | null
} {
  try {
    const info = imageSize(buffer)
    const width = typeof info.width === 'number' && info.width > 0 ? Math.trunc(info.width) : null
    const height =
      typeof info.height === 'number' && info.height > 0 ? Math.trunc(info.height) : null
    const type =
      typeof info.type === 'string' && info.type.trim() ? info.type.trim().toLowerCase() : null
    return { width, height, type }
  } catch {
    return { width: null, height: null, type: null }
  }
}

const normalizeFallbackExt = (fallbackExt?: string) => {
  const clean = (fallbackExt ?? '').replace(/^\./, '').trim().toLowerCase()
  return IMAGE_SIZE_TYPE_TO_EXT[clean] ?? ''
}

const pickExtFromUrl = (url: string) => {
  try {
    const parsed = new URL(url)
    return normalizeFallbackExt(path.extname(parsed.pathname))
  } catch {
    return ''
  }
}

export async function saveCgBufferToLocal(
  gameId: number,
  buffer: Buffer,
  fallbackExt?: string,
): Promise<{
  url: string
  width: number | null
  height: number | null
  fileSize: number
}> {
  if (buffer.byteLength <= 0 || buffer.byteLength > MAX_CG_FILE_BYTES) {
    throw new Error('图片大小需在 1B 到 30MB 之间')
  }

  const info = detectCgImageInfo(buffer)
  const detectedExt = info.type ? IMAGE_SIZE_TYPE_TO_EXT[info.type] : ''
  const resolvedFallback = normalizeFallbackExt(fallbackExt)
  const ext = detectedExt || resolvedFallback || (info.width && info.height ? 'png' : '')

  if (!ext) {
    throw new Error('不支持的图片格式')
  }

  const hash16 = createHash('sha256').update(buffer).digest('hex').slice(0, 16)
  const fileName = `${hash16}.${ext}`
  const targetDir = path.join(/*turbopackIgnore: true*/ getAssetsDir(), 'cg', String(gameId))
  const destination = path.join(/*turbopackIgnore: true*/ targetDir, fileName)

  await fs.mkdir(/*turbopackIgnore: true*/ targetDir, { recursive: true })

  let exists = false
  try {
    await fs.access(/*turbopackIgnore: true*/ destination)
    exists = true
  } catch {
    exists = false
  }

  if (!exists) {
    const temporary = path.join(/*turbopackIgnore: true*/ targetDir, `.${randomUUID()}.tmp`)
    try {
      await fs.writeFile(/*turbopackIgnore: true*/ temporary, buffer, { flag: 'wx' })
      await fs.rename(/*turbopackIgnore: true*/ temporary, destination)
    } finally {
      await fs.rm(/*turbopackIgnore: true*/ temporary, { force: true }).catch(() => undefined)
    }
  }

  return {
    url: `/assets/cg/${gameId}/${fileName}`,
    width: info.width,
    height: info.height,
    fileSize: buffer.byteLength,
  }
}

export async function downloadRemoteCgToLocal(
  gameId: number,
  remoteUrl: string,
): Promise<{
  url: string
  width: number | null
  height: number | null
  fileSize: number
}> {
  const trimmed = remoteUrl.trim()
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error('仅支持下载 http/https 远程图片')
  }

  const response = await axios.get<ArrayBuffer>(trimmed, {
    adapter: 'fetch',
    responseType: 'arraybuffer',
    timeout: 20_000,
    maxContentLength: MAX_CG_FILE_BYTES,
    headers: {
      'User-Agent': REMOTE_DOWNLOAD_USER_AGENT,
      Accept: 'image/*',
    },
  })

  const buffer = Buffer.from(response.data)
  if (buffer.byteLength <= 0 || buffer.byteLength > MAX_CG_FILE_BYTES) {
    throw new Error('远程图片大小超出限制')
  }

  const rawContentType =
    typeof response.headers['content-type'] === 'string'
      ? response.headers['content-type'].split(';')[0].trim().toLowerCase()
      : ''
  const extFromHeader = CONTENT_TYPE_TO_EXT[rawContentType] ?? ''
  const extFromUrl = pickExtFromUrl(trimmed)
  const info = detectCgImageInfo(buffer)

  if (!info.type && !rawContentType.startsWith('image/')) {
    throw new Error('远程链接返回的内容不是有效图片')
  }

  return saveCgBufferToLocal(gameId, buffer, extFromHeader || extFromUrl || 'png')
}

export async function cleanupUnusedCgImages(
  rows: Array<{ url: string | null; thumbnail?: string | null }>,
) {
  const candidates = Array.from(
    new Set(
      rows
        .flatMap((row) => [row.url ?? '', row.thumbnail ?? ''])
        .map((item) => item.trim())
        .filter(
          (url) => url.startsWith('/assets/cg/') && !url.includes('..') && !url.includes('\\'),
        ),
    ),
  )

  if (!candidates.length) {
    return
  }

  const [stillInCg, stillInGames] = await Promise.all([
    db
      .select({ url: CGTable.url, thumbnail: CGTable.thumbnail })
      .from(CGTable)
      .where(or(inArray(CGTable.url, candidates), inArray(CGTable.thumbnail, candidates))),
    db
      .select({ bg: GameInfoTable.bg, cover: GameInfoTable.cover })
      .from(GameInfoTable)
      .where(or(inArray(GameInfoTable.bg, candidates), inArray(GameInfoTable.cover, candidates))),
  ])

  const referencedSet = new Set<string>()
  for (const row of stillInCg) {
    if (row.url?.trim()) referencedSet.add(row.url.trim())
    if (row.thumbnail?.trim()) referencedSet.add(row.thumbnail.trim())
  }
  for (const row of stillInGames) {
    if (row.bg?.trim()) referencedSet.add(row.bg.trim())
    if (row.cover?.trim()) referencedSet.add(row.cover.trim())
  }

  const roots = [getAssetsDir(), getLegacyPublicAssetsDir()]

  await Promise.all(
    candidates
      .filter((url) => !referencedSet.has(url))
      .map(async (url) => {
        const match = url.match(LOCAL_CG_ASSET_RE)
        if (!match) {
          return
        }

        const [, gameIdStr, filename] = match
        if (
          !filename ||
          filename === '.' ||
          filename === '..' ||
          path.basename(filename) !== filename
        ) {
          return
        }

        await Promise.all(
          roots.map(async (root) => {
            const filePath = path.join(/*turbopackIgnore: true*/ root, 'cg', gameIdStr, filename)
            try {
              await fs.rm(/*turbopackIgnore: true*/ filePath, { force: true })
            } catch {
              // Ignore cleanup errors for missing or inaccessible files
            }
          }),
        )
      }),
  )
}

export async function scanCgImageFilesInDirectory(
  directory: string,
  recursive: boolean,
): Promise<{ files: string[]; truncated: boolean }> {
  const normalizedDir = directory.trim()
  if (!normalizedDir || !path.isAbsolute(normalizedDir)) {
    throw new Error('请输入有效的本地绝对目录路径')
  }

  let stat
  try {
    stat = await fs.stat(/*turbopackIgnore: true*/ normalizedDir)
  } catch {
    throw new Error('所选目录不存在或无法访问')
  }

  if (!stat.isDirectory()) {
    throw new Error('所选路径不是有效目录')
  }

  const collected: string[] = []

  async function walk(currentDir: string) {
    const entries = await fs.readdir(/*turbopackIgnore: true*/ currentDir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = path.join(/*turbopackIgnore: true*/ currentDir, entry.name)
      if (entry.isDirectory()) {
        if (recursive) {
          await walk(fullPath)
        }
        continue
      }
      if (!entry.isFile()) {
        continue
      }
      const ext = path.extname(entry.name).toLowerCase()
      if (CG_ALLOWED_EXTENSIONS.has(ext)) {
        collected.push(fullPath)
      }
    }
  }

  await walk(normalizedDir)
  collected.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))

  return {
    files: collected.slice(0, MAX_DIRECTORY_IMPORT_FILES),
    truncated: collected.length > MAX_DIRECTORY_IMPORT_FILES,
  }
}

export async function ensureCgGameExists(gameId: number): Promise<boolean> {
  const rows = await db
    .select({ id: GameInfoTable.id })
    .from(GameInfoTable)
    .where(eq(GameInfoTable.id, gameId))
    .limit(1)

  return Boolean(rows[0])
}

export async function getGameCgDedupeContext(gameId: number) {
  const existingRows = await db
    .select({
      url: CGTable.url,
      sortOrder: CGTable.sortOrder,
    })
    .from(CGTable)
    .where(eq(CGTable.gameId, gameId))

  const existingUrls = new Set(existingRows.map((item) => item.url.trim()).filter(Boolean))
  let maxSortOrder = 0
  for (const row of existingRows) {
    if (typeof row.sortOrder === 'number' && row.sortOrder > maxSortOrder) {
      maxSortOrder = row.sortOrder
    }
  }

  return { existingUrls, nextSortOrder: maxSortOrder + 1 }
}
