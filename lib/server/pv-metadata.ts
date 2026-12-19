import { sql } from 'drizzle-orm'

import { db } from '@/lib/drizzle'

import type { PvMetadata } from '@/types/pv'

let schemaReady: Promise<unknown> | undefined

export function ensurePvMetadataSchema() {
  schemaReady ??= db
    .run(sql`
    CREATE TABLE IF NOT EXISTS game_pv_metadata (
      pvId integer PRIMARY KEY REFERENCES game_pv(id) ON DELETE CASCADE,
      metadata text NOT NULL
    )
  `)
    .catch((error) => {
      schemaReady = undefined
      throw error
    })
  return schemaReady
}

export function normalizePvCover(value: unknown) {
  if (typeof value !== 'string' || value.length > 2048) return ''
  if (/^\/assets\/pv\/covers\/[a-f0-9]+\.(png|jpg|jpeg|webp|gif|avif|bmp)$/.test(value))
    return value
  const url = value.replace(/^(?:http:)?\/\//, 'https://')
  return /^https:\/\/(?:[\w-]+\.)*(?:hdslb\.com|ytimg\.com)\//i.test(url) ? url : ''
}

export function normalizePvMetadata(value: unknown): PvMetadata | undefined {
  if (!value || typeof value !== 'object') return undefined

  const { category, style, year, character, purpose, duration } = value as Partial<PvMetadata>
  const clean = (field: unknown) => (typeof field === 'string' ? field.trim().slice(0, 100) : '')
  const input = value as Partial<PvMetadata>
  const date = clean(input.publishedAt)
  const publishedAt =
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().startsWith(date)
      ? date
      : ''
  const characters = Array.isArray(input.characters)
    ? input.characters
        .map((item) => ({ id: clean(item?.id), name: clean(item?.name) }))
        .filter((item) => item.name)
    : undefined

  return {
    cover: normalizePvCover((value as PvMetadata).cover),
    videoCover: normalizePvCover((value as PvMetadata).videoCover),
    category: clean(category),
    style: clean(style),
    publishedAt,
    uploader: clean(input.uploader),
    characters,
    year:
      publishedAt.slice(0, 4) ||
      (typeof year === 'string' && /^\d{4}$/.test(year.trim()) ? year.trim() : ''),
    character: characters ? characters.map((item) => item.name).join('、') : clean(character),
    purpose: clean(purpose),
    duration:
      typeof duration === 'number' && Number.isFinite(duration) && duration > 0
        ? Math.min(Math.max(1, Math.round(duration)), 359999)
        : null,
  }
}
