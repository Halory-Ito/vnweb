import { inArray } from 'drizzle-orm'
import fs from 'node:fs/promises'
import path from 'node:path'

import { CharacterTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getAssetsDir, getLegacyPublicAssetsDir } from '@/lib/server/runtime-paths.mjs'

import type { CharacterRecord } from '@/types/character'

const LOCAL_CHARACTER_ASSET_RE = /^\/assets\/characters\/(\d+)\/([^/]+)$/

const toTrimmedString = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

const toNullableInt = (value: unknown) => {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const num = Number(value)
  return Number.isFinite(num) ? Math.trunc(num) : null
}

const serializeTuple = (value: unknown) => {
  if (!Array.isArray(value)) {
    return ''
  }
  const first = typeof value[0] === 'string' ? value[0].trim() || null : null
  const second = typeof value[1] === 'string' ? value[1].trim() || null : null
  if (!first && !second) {
    return ''
  }
  return JSON.stringify([first, second])
}

export function buildCharacterWriteFields(payload: Record<string, unknown>) {
  return {
    name: toTrimmedString(payload.name),
    original: toTrimmedString(payload.original),
    description: toTrimmedString(payload.description),
    imageUrl: toTrimmedString(payload.imageUrl),
    bloodType: toTrimmedString(payload.bloodType),
    height: toNullableInt(payload.height),
    weight: toNullableInt(payload.weight),
    bust: toNullableInt(payload.bust),
    waist: toNullableInt(payload.waist),
    hips: toNullableInt(payload.hips),
    age: toNullableInt(payload.age),
    birthdayMonth: toNullableInt(payload.birthdayMonth),
    birthdayDay: toNullableInt(payload.birthdayDay),
    sex: serializeTuple(payload.sex),
    gender: serializeTuple(payload.gender),
  }
}

export function normalizeCharacterRecord(row: typeof CharacterTable.$inferSelect): CharacterRecord {
  return {
    id: row.id,
    gameId: row.gameId,
    vndbId: row.vndbId,
    name: row.name,
    original: row.original ?? '',
    description: row.description ?? '',
    imageUrl: row.imageUrl ?? '',
    bloodType: row.bloodType ?? '',
    height: row.height ?? null,
    weight: row.weight ?? null,
    bust: row.bust ?? null,
    waist: row.waist ?? null,
    hips: row.hips ?? null,
    age: row.age ?? null,
    birthdayMonth: row.birthdayMonth ?? null,
    birthdayDay: row.birthdayDay ?? null,
    sex: row.sex ?? '',
    gender: row.gender ?? '',
    createdAt: row.createdAt ?? '',
    updatedAt: row.updatedAt ?? '',
  }
}

export async function cleanupUnusedCharacterImages(
  rows: Array<{ gameId: number; imageUrl: string | null }>,
) {
  const candidates = Array.from(
    new Set(
      rows
        .map((row) => (row.imageUrl ?? '').trim())
        .filter(
          (url) =>
            url.startsWith('/assets/characters/') && !url.includes('..') && !url.includes('\\'),
        ),
    ),
  )

  if (!candidates.length) {
    return
  }

  const stillReferenced = await db
    .select({ imageUrl: CharacterTable.imageUrl })
    .from(CharacterTable)
    .where(inArray(CharacterTable.imageUrl, candidates))

  const referencedSet = new Set(
    stillReferenced.map((item) => (item.imageUrl ?? '').trim()).filter(Boolean),
  )

  const roots = [getAssetsDir(), getLegacyPublicAssetsDir()]

  await Promise.all(
    candidates
      .filter((url) => !referencedSet.has(url))
      .map(async (url) => {
        const match = url.match(LOCAL_CHARACTER_ASSET_RE)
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
            const filePath = path.join(
              /*turbopackIgnore: true*/ root,
              'characters',
              gameIdStr,
              filename,
            )
            try {
              await fs.rm(/*turbopackIgnore: true*/ filePath, { force: true })
            } catch {
              // Ignore cleanup errors for missing or inaccessible local asset files
            }
          }),
        )
      }),
  )
}
