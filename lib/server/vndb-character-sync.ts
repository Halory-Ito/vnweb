import dayjs from 'dayjs'
import { and, eq } from 'drizzle-orm'

import { CharacterTable, GameQuoteTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getCharacterProvider } from '@/lib/providers/characters'
import { cleanupUnusedCharacterImages } from '@/lib/server/character-image-cleanup'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'
import {
  isPlatformVisibilityKey,
  isValidPlatformFeaturePair,
} from '@/lib/settings/platform-visibility'

import type { NormalizedCharacterRow } from '@/lib/providers'
import type { CharacterSyncMode } from '@/types/character'

export type { NormalizedCharacterRow }

export type CharacterSource = string

// ── 合并策略工具 ──────────────────────────────────────────

const normalizeNameKey = (value: string) =>
  value
    .toLocaleLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '')
    .trim()

const isBlank = (value: string | null | undefined) => !value || !value.trim()

const pickText = (incoming: string, existing: string | null) =>
  !isBlank(incoming) ? incoming : (existing ?? '')

const toNameKeys = (name: string, original: string) => {
  const keys = new Set<string>()
  const normalizedName = normalizeNameKey(name)
  const normalizedOriginal = normalizeNameKey(original)

  if (normalizedName) {
    keys.add(normalizedName)
  }

  if (normalizedOriginal) {
    keys.add(normalizedOriginal)
  }

  return Array.from(keys)
}

const dedupeByVndbId = (rows: NormalizedCharacterRow[]) => {
  const seen = new Set<string>()
  const result: NormalizedCharacterRow[] = []
  for (const row of rows) {
    if (!seen.has(row.vndbId)) {
      seen.add(row.vndbId)
      result.push(row)
    }
  }
  return result
}

// ── 多源合并 ──────────────────────────────────────────────

type CharacterMergeStrategy = 'prefer_vndb' | 'prefer_bangumi' | 'prefer_bangumi_with_vndb_fallback'

const mergeCharacterRows = (
  vndbRows: NormalizedCharacterRow[],
  bgmRows: NormalizedCharacterRow[],
  strategy: CharacterMergeStrategy,
) => {
  if (!bgmRows.length) {
    return vndbRows
  }

  if (!vndbRows.length) {
    return bgmRows
  }

  const vndbByName = new Map<string, NormalizedCharacterRow>()
  const bgmByName = new Map<string, NormalizedCharacterRow>()

  for (const row of vndbRows) {
    for (const key of toNameKeys(row.name, row.original)) {
      if (!vndbByName.has(key)) {
        vndbByName.set(key, row)
      }
    }
  }

  for (const row of bgmRows) {
    for (const key of toNameKeys(row.name, row.original)) {
      if (!bgmByName.has(key)) {
        bgmByName.set(key, row)
      }
    }
  }

  if (strategy === 'prefer_vndb') {
    const merged = [...vndbRows]
    const used = new Set(merged.map((item) => item.vndbId))
    for (const row of bgmRows) {
      const hasMatch = toNameKeys(row.name, row.original).some((key) => vndbByName.has(key))
      if (!hasMatch && !used.has(row.vndbId)) {
        merged.push(row)
        used.add(row.vndbId)
      }
    }
    return merged
  }

  const result = new Map<string, NormalizedCharacterRow>()

  for (const bgmRow of bgmRows) {
    const matchedVndb = toNameKeys(bgmRow.name, bgmRow.original)
      .map((key) => vndbByName.get(key))
      .find(Boolean)

    if (matchedVndb && strategy === 'prefer_bangumi_with_vndb_fallback') {
      result.set(bgmRow.vndbId, {
        ...matchedVndb,
        ...bgmRow,
        name: isBlank(bgmRow.name) ? matchedVndb.name : bgmRow.name,
        original: isBlank(bgmRow.original) ? matchedVndb.original : bgmRow.original,
        description: isBlank(bgmRow.description) ? matchedVndb.description : bgmRow.description,
        imageUrl: isBlank(bgmRow.imageUrl) ? matchedVndb.imageUrl : bgmRow.imageUrl,
      })
      continue
    }

    result.set(bgmRow.vndbId, bgmRow)
  }

  for (const vndbRow of vndbRows) {
    const hasMatch = toNameKeys(vndbRow.name, vndbRow.original).some((key) => bgmByName.has(key))
    if (!hasMatch) {
      result.set(vndbRow.vndbId, vndbRow)
    }
  }

  return Array.from(result.values())
}

// ── 主同步函数 ────────────────────────────────────────────

export async function canSyncCharacters(source = 'vndb'): Promise<boolean> {
  if (source === 'both')
    return (await canSyncCharacters('vndb')) && (await canSyncCharacters('bangumi'))
  return (
    isPlatformVisibilityKey(source) &&
    isValidPlatformFeaturePair('character-metadata', source) &&
    (await isPlatformEnabledOnServer(source, 'character-metadata'))
  )
}
export const syncVndbCharactersByGameId = async (
  gameId: number,
  options?: {
    source?: CharacterSource
    mergeStrategy?: CharacterMergeStrategy
    saveImagesToLocal?: boolean
    syncMode?: CharacterSyncMode
  },
) => {
  const source = options?.source ?? 'vndb'
  if (!(await canSyncCharacters(source)))
    return { gameId, vnId: '', bgmSubjectId: '', total: 0, inserted: 0, updated: 0, removed: 0 }
  const mergeStrategy = options?.mergeStrategy ?? 'prefer_bangumi_with_vndb_fallback'
  const saveImagesToLocal = options?.saveImagesToLocal ?? true
  const syncMode: CharacterSyncMode = options?.syncMode === 'replace' ? 'replace' : 'merge'

  const now = dayjs().toISOString()

  // 'both' 模式：合并 vndb + bangumi（向后兼容）
  if (source === 'both') {
    const vndbProvider = getCharacterProvider('vndb')
    const bangumiProvider = getCharacterProvider('bangumi')

    const vnId = vndbProvider ? ((await vndbProvider.resolveExternalId(gameId)) ?? '') : ''
    const bgmSubjectId = bangumiProvider
      ? ((await bangumiProvider.resolveExternalId(gameId)) ?? '')
      : ''

    if (!vnId && !bgmSubjectId) {
      return {
        gameId,
        vnId: '',
        bgmSubjectId: '',
        total: 0,
        inserted: 0,
        updated: 0,
        removed: 0,
      }
    }

    const vndbRows =
      vndbProvider && vnId
        ? await vndbProvider.fetchCharacters({
            gameId,
            externalId: vnId,
            saveImagesToLocal,
            now,
          })
        : []
    const bgmRows =
      bangumiProvider && bgmSubjectId
        ? await bangumiProvider.fetchCharacters({
            gameId,
            externalId: bgmSubjectId,
            saveImagesToLocal,
            now,
          })
        : []

    const rows = dedupeByVndbId(mergeCharacterRows(vndbRows, bgmRows, mergeStrategy))
    const result = await upsertCharacters(gameId, rows, now, syncMode)
    return { gameId, vnId, bgmSubjectId, ...result }
  }

  // 单源模式：通过数据源注册表动态查找
  const provider = getCharacterProvider(source)
  if (!provider) {
    return {
      gameId,
      vnId: '',
      bgmSubjectId: '',
      total: 0,
      inserted: 0,
      updated: 0,
      removed: 0,
    }
  }

  const externalId = (await provider.resolveExternalId(gameId)) ?? ''
  if (!externalId) {
    return {
      gameId,
      vnId: '',
      bgmSubjectId: '',
      total: 0,
      inserted: 0,
      updated: 0,
      removed: 0,
    }
  }

  const rows = dedupeByVndbId(
    await provider.fetchCharacters({
      gameId,
      externalId,
      saveImagesToLocal,
      now,
    }),
  )
  const result = await upsertCharacters(gameId, rows, now, syncMode)

  // 兼容返回格式：根据 source 填充 vnId 或 bgmSubjectId
  return {
    gameId,
    vnId: source === 'vndb' ? externalId : '',
    bgmSubjectId: source === 'bangumi' ? externalId : '',
    ...result,
  }
}

// ── 数据库写入 ────────────────────────────────────────────

type ExistingCharacterRow = typeof CharacterTable.$inferSelect

const resolveUniqueReplacementTarget = (
  existing: ExistingCharacterRow,
  incomingByNameKey: Map<string, NormalizedCharacterRow[]>,
) => {
  const matchedIds = new Set<string>()
  for (const key of toNameKeys(existing.name, existing.original ?? '')) {
    const matches = incomingByNameKey.get(key)
    if (!matches) {
      continue
    }
    for (const item of matches) {
      matchedIds.add(item.vndbId)
    }
  }
  return matchedIds.size === 1 ? Array.from(matchedIds)[0] : null
}

const replaceCharacters = async (
  gameId: number,
  rows: NormalizedCharacterRow[],
  existingRows: ExistingCharacterRow[],
) => {
  const existingByVndbId = new Map(existingRows.map((item) => [item.vndbId, item]))
  const incomingIds = new Set(rows.map((item) => item.vndbId))
  const incomingByNameKey = new Map<string, NormalizedCharacterRow[]>()

  for (const row of rows) {
    for (const key of toNameKeys(row.name, row.original)) {
      const list = incomingByNameKey.get(key) ?? []
      list.push(row)
      incomingByNameKey.set(key, list)
    }
  }

  const quoteMigrations: Array<{ fromVndbId: string; toVndbId: string }> = []
  for (const existing of existingRows) {
    if (incomingIds.has(existing.vndbId)) {
      continue
    }
    const targetVndbId = resolveUniqueReplacementTarget(existing, incomingByNameKey)
    if (targetVndbId) {
      quoteMigrations.push({ fromVndbId: existing.vndbId, toVndbId: targetVndbId })
    }
  }

  const insertPayload = rows.map((row) => {
    const preservedCreatedAt = existingByVndbId.get(row.vndbId)?.createdAt
    return preservedCreatedAt ? { ...row, createdAt: preservedCreatedAt } : row
  })

  await db.transaction(async (tx) => {
    for (const migration of quoteMigrations) {
      await tx
        .update(GameQuoteTable)
        .set({ characterId: migration.toVndbId })
        .where(
          and(
            eq(GameQuoteTable.gameId, gameId),
            eq(GameQuoteTable.characterId, migration.fromVndbId),
          ),
        )
    }

    if (existingRows.length > 0) {
      await tx.delete(CharacterTable).where(eq(CharacterTable.gameId, gameId))
    }
    await tx.insert(CharacterTable).values(insertPayload)
  })

  await cleanupUnusedCharacterImages(existingRows)

  const updated = rows.filter((row) => existingByVndbId.has(row.vndbId)).length
  return {
    total: rows.length,
    inserted: rows.length - updated,
    updated,
    removed: existingRows.length - updated,
  }
}

const buildMergedUpdateValues = (
  incoming: NormalizedCharacterRow,
  existing: ExistingCharacterRow,
  now: string,
) => ({
  name: pickText(incoming.name, existing.name),
  original: pickText(incoming.original, existing.original),
  description: pickText(incoming.description, existing.description),
  imageUrl: pickText(incoming.imageUrl, existing.imageUrl),
  bloodType: pickText(incoming.bloodType, existing.bloodType),
  height: incoming.height ?? existing.height,
  weight: incoming.weight ?? existing.weight,
  bust: incoming.bust ?? existing.bust,
  waist: incoming.waist ?? existing.waist,
  hips: incoming.hips ?? existing.hips,
  age: incoming.age ?? existing.age,
  birthdayMonth: incoming.birthdayMonth ?? existing.birthdayMonth,
  birthdayDay: incoming.birthdayDay ?? existing.birthdayDay,
  sex: pickText(incoming.sex, existing.sex),
  gender: pickText(incoming.gender, existing.gender),
  updatedAt: now,
})

const mergeIntoCharacters = async (
  gameId: number,
  rows: NormalizedCharacterRow[],
  existingRows: ExistingCharacterRow[],
  now: string,
) => {
  const existingByVndbId = new Map(existingRows.map((item) => [item.vndbId, item]))
  const existingByNameKey = new Map<string, ExistingCharacterRow[]>()

  for (const row of existingRows) {
    for (const key of toNameKeys(row.name, row.original ?? '')) {
      const list = existingByNameKey.get(key) ?? []
      list.push(row)
      existingByNameKey.set(key, list)
    }
  }

  const matchedExistingIds = new Set<number>()
  const updatePairs: Array<{ existing: ExistingCharacterRow; incoming: NormalizedCharacterRow }> =
    []
  const unmatchedAfterId: NormalizedCharacterRow[] = []

  // Pass 1: exact vndbId match
  for (const row of rows) {
    const matched = existingByVndbId.get(row.vndbId)
    if (matched && !matchedExistingIds.has(matched.id)) {
      matchedExistingIds.add(matched.id)
      updatePairs.push({ existing: matched, incoming: row })
    } else {
      unmatchedAfterId.push(row)
    }
  }

  // Pass 2: normalized name / original name match across providers
  const insertRows: NormalizedCharacterRow[] = []
  for (const row of unmatchedAfterId) {
    let matchedByName: ExistingCharacterRow | undefined
    for (const key of toNameKeys(row.name, row.original)) {
      const candidate = (existingByNameKey.get(key) ?? []).find(
        (item) => !matchedExistingIds.has(item.id),
      )
      if (candidate) {
        matchedByName = candidate
        break
      }
    }

    if (matchedByName) {
      matchedExistingIds.add(matchedByName.id)
      updatePairs.push({ existing: matchedByName, incoming: row })
    } else {
      insertRows.push(row)
    }
  }

  const obsoleteImages: Array<{ gameId: number; imageUrl: string | null }> = []
  const updatePayloads = updatePairs.map(({ existing, incoming }) => {
    const values = buildMergedUpdateValues(incoming, existing, now)
    if (existing.imageUrl && existing.imageUrl !== values.imageUrl) {
      obsoleteImages.push({ gameId, imageUrl: existing.imageUrl })
    }
    return { existingId: existing.id, values }
  })

  await db.transaction(async (tx) => {
    if (insertRows.length > 0) {
      await tx.insert(CharacterTable).values(insertRows)
    }

    for (const item of updatePayloads) {
      await tx.update(CharacterTable).set(item.values).where(eq(CharacterTable.id, item.existingId))
    }
  })

  await cleanupUnusedCharacterImages(obsoleteImages)

  return {
    total: rows.length,
    inserted: insertRows.length,
    updated: updatePayloads.length,
    removed: 0,
  }
}

const upsertCharacters = async (
  gameId: number,
  rows: NormalizedCharacterRow[],
  now: string,
  syncMode: CharacterSyncMode,
) => {
  if (!rows.length) {
    return { total: 0, inserted: 0, updated: 0, removed: 0 }
  }

  const existingRows = await db
    .select()
    .from(CharacterTable)
    .where(eq(CharacterTable.gameId, gameId))
    .orderBy(CharacterTable.id)

  if (syncMode === 'replace') {
    return replaceCharacters(gameId, rows, existingRows)
  }

  return mergeIntoCharacters(gameId, rows, existingRows, now)
}
