import { inArray } from 'drizzle-orm'
import { imageSize } from 'image-size'
import { createHash, randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

import { GameOstSongsTable, GameOstTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getAssetsDir } from '@/lib/server/runtime-paths.mjs'

export const MAX_OST_COVER_BYTES = 20 * 1024 * 1024
export const MAX_OST_AUDIO_BYTES = 200 * 1024 * 1024

const COVER_TYPE_TO_EXT: Record<string, string> = {
  png: 'png',
  jpg: 'jpg',
  jpeg: 'jpg',
  webp: 'webp',
  gif: 'gif',
  bmp: 'bmp',
  avif: 'avif',
}

const COVER_MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/x-ms-bmp': 'bmp',
  'image/avif': 'avif',
}

const AUDIO_ALLOWED_EXTS = new Set(['mp3', 'flac', 'wav', 'ogg', 'm4a', 'aac', 'opus'])

const AUDIO_MIME_TO_EXT: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/flac': 'flac',
  'audio/x-flac': 'flac',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/wave': 'wav',
  'audio/ogg': 'ogg',
  'application/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/opus': 'opus',
}

const MANAGED_OST_ASSET_RE = /^\/assets\/ost\/(covers|audio)\/([a-zA-Z0-9._-]+)$/

async function writeAtomicFile(targetDir: string, fileName: string, buffer: Buffer) {
  await fs.mkdir(/*turbopackIgnore: true*/ targetDir, { recursive: true })
  const destination = path.join(/*turbopackIgnore: true*/ targetDir, fileName)

  try {
    await fs.access(/*turbopackIgnore: true*/ destination)
    return
  } catch {
    // File does not exist yet
  }

  const temporary = path.join(/*turbopackIgnore: true*/ targetDir, `.${randomUUID()}.tmp`)
  try {
    await fs.writeFile(/*turbopackIgnore: true*/ temporary, buffer, { flag: 'wx' })
    await fs.rename(/*turbopackIgnore: true*/ temporary, destination)
  } finally {
    await fs.rm(/*turbopackIgnore: true*/ temporary, { force: true }).catch(() => undefined)
  }
}

function resolveCoverExtension(buffer: Buffer, fileName: string, mimeType: string): string {
  try {
    const info = imageSize(buffer)
    const detected = info.type ? COVER_TYPE_TO_EXT[info.type.toLowerCase()] : ''
    if (detected) return detected
  } catch {
    // Fall back to extension / MIME
  }

  const rawExt = path.extname(fileName).replace(/^\./, '').toLowerCase()
  if (COVER_TYPE_TO_EXT[rawExt]) {
    return COVER_TYPE_TO_EXT[rawExt]
  }

  return COVER_MIME_TO_EXT[mimeType.toLowerCase()] ?? ''
}

function resolveAudioExtension(fileName: string, mimeType: string): string {
  const rawExt = path.extname(fileName).replace(/^\./, '').toLowerCase()
  if (AUDIO_ALLOWED_EXTS.has(rawExt)) {
    return rawExt
  }
  return AUDIO_MIME_TO_EXT[mimeType.toLowerCase()] ?? ''
}

export async function saveOstCoverFile(file: File) {
  return saveMediaCoverFile(file, 'ost')
}

export async function saveMediaCoverFile(
  file: File,
  domain: 'ost' | 'pv',
): Promise<{ url: string }> {
  if (file.size <= 0 || file.size > MAX_OST_COVER_BYTES) {
    throw new Error('封面图片大小需在 1B 到 20MB 之间')
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const ext = resolveCoverExtension(buffer, file.name, file.type)
  if (!ext) {
    throw new Error('仅支持 png、jpg、webp、gif、bmp、avif 格式的图片')
  }

  const hash16 = createHash('sha256').update(buffer).digest('hex').slice(0, 16)
  const fileName = `${hash16}.${ext}`
  const targetDir = path.join(/*turbopackIgnore: true*/ getAssetsDir(), domain, 'covers')
  await writeAtomicFile(targetDir, fileName, buffer)

  return {
    url: `/assets/${domain}/covers/${fileName}`,
  }
}

export async function saveOstAudioFile(file: File): Promise<{
  url: string
  mediaType: string
  name: string
}> {
  if (file.size <= 0 || file.size > MAX_OST_AUDIO_BYTES) {
    throw new Error('音频文件大小需在 1B 到 200MB 之间')
  }

  const ext = resolveAudioExtension(file.name, file.type)
  if (!ext) {
    throw new Error('仅支持 mp3、flac、wav、ogg、m4a、aac、opus 格式的音频')
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const hash16 = createHash('sha256').update(buffer).digest('hex').slice(0, 16)
  const fileName = `${hash16}.${ext}`
  const targetDir = path.join(/*turbopackIgnore: true*/ getAssetsDir(), 'ost', 'audio')
  await writeAtomicFile(targetDir, fileName, buffer)

  const baseName = path.basename(file.name, path.extname(file.name)).trim() || '未命名曲目'

  return {
    url: `/assets/ost/audio/${fileName}`,
    mediaType: ext,
    name: baseName,
  }
}

export function isValidOstAssetOrUrl(raw: string): boolean {
  const trimmed = raw.trim()
  if (!trimmed) return false
  if (/^https?:\/\//i.test(trimmed)) {
    return URL.canParse(trimmed)
  }
  if (trimmed.startsWith('/')) {
    return !trimmed.includes('..') && !trimmed.includes('\\')
  }
  return false
}

export async function cleanupUnusedOstAssets(rawUrls: Array<string | null | undefined>) {
  const candidates = [
    ...new Set(
      rawUrls
        .map((item) => (typeof item === 'string' ? (item.split(/[?#]/)[0]?.trim() ?? '') : ''))
        .filter((item) => MANAGED_OST_ASSET_RE.test(item)),
    ),
  ]

  if (candidates.length === 0) return

  const [stillUsedCovers, stillUsedAudio] = await Promise.all([
    db
      .select({ cover: GameOstTable.cover })
      .from(GameOstTable)
      .where(inArray(GameOstTable.cover, candidates)),
    db
      .select({ url: GameOstSongsTable.url })
      .from(GameOstSongsTable)
      .where(inArray(GameOstSongsTable.url, candidates)),
  ])

  const inUse = new Set<string>([
    ...stillUsedCovers.map((row) => row.cover.split(/[?#]/)[0]?.trim() ?? ''),
    ...stillUsedAudio.map((row) => row.url.split(/[?#]/)[0]?.trim() ?? ''),
  ])

  const assetsRoot = path.resolve(getAssetsDir())

  for (const assetUrl of candidates) {
    if (inUse.has(assetUrl)) continue
    const match = MANAGED_OST_ASSET_RE.exec(assetUrl)
    if (!match) continue
    const [, folder, fileName] = match
    const fullPath = path.resolve(/*turbopackIgnore: true*/ assetsRoot, 'ost', folder, fileName)
    if (!fullPath.startsWith(assetsRoot + path.sep)) continue
    await fs.rm(/*turbopackIgnore: true*/ fullPath, { force: true }).catch(() => undefined)
  }
}
