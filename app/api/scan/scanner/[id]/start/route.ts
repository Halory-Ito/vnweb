import dayjs from 'dayjs'
import { and, count, eq, inArray, or, sql } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import fs from 'node:fs/promises'
import path from 'node:path'

import {
  CharacterTable,
  GameIdMapTable,
  GameInfoTable,
  GamePlayTable,
  ScanErrorTable,
  ScannerTable,
  relateWebsiteTable,
} from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getCharacterProvider } from '@/lib/providers/characters'
import { localizeGameImageFields } from '@/lib/server/game-image-storage'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'
import {
  collectScanCandidates,
  findFirstExeInDir,
  isAccessibleDirectory,
  isSubPathInsideRoot,
  mergeExcludePatterns,
  normalizePathForCompare,
  type ScanCandidate,
} from '@/lib/server/scan-fs'
import {
  fetchGameInfoByProvider,
  isAbortError,
  isValidScanProvider,
  searchGameIdByProvider,
} from '@/lib/server/scan-providers'
import { finishRunningScan, registerRunningScan } from '@/lib/server/scan-runtime'
import { readScanSettings } from '@/lib/server/scan-settings'
import { ensureScannerSchema } from '@/lib/server/scanner-schema'
import { syncVndbCharactersByGameId } from '@/lib/server/vndb-character-sync'

import type { GameInfo } from '@/types/game'

type StartScanPayload = {
  selectedPaths?: string[]
}

function matchesExecutable(exePath: string) {
  const absolutePath = path.resolve(exePath).replaceAll('\\', '/')
  return sql`lower(replace(${GamePlayTable.exePath}, char(92), '/')) = lower(${absolutePath})`
}

const saveGameInfo = async (
  gameInfo: GameInfo,
  provider: string,
  externalId: string,
  exePath: string,
): Promise<{ gameId: number | null; inserted: boolean }> => {
  const uniqueName = (gameInfo.nameCn || gameInfo.name || '').trim()
  if (!uniqueName) {
    return { gameId: null, inserted: false }
  }

  const normalizedProvider = provider.trim()
  const normalizedExternalId = externalId.trim()

  if (normalizedProvider && normalizedExternalId) {
    const existsByMap = await db
      .select({ id: GameIdMapTable.id, gameId: GameIdMapTable.gameId })
      .from(GameIdMapTable)
      .where(
        and(
          eq(GameIdMapTable.provider, normalizedProvider),
          eq(GameIdMapTable.externalId, normalizedExternalId),
        ),
      )
      .limit(1)

    if (existsByMap[0]) {
      return { gameId: existsByMap[0].gameId, inserted: false }
    }
  }

  const candidateNames = Array.from(
    new Set([uniqueName, gameInfo.name.trim(), gameInfo.nameCn.trim()].filter(Boolean)),
  )

  const [existingPath] = exePath
    ? await db
        .select({ id: GamePlayTable.gameId })
        .from(GamePlayTable)
        .where(matchesExecutable(exePath))
        .limit(1)
    : []

  const existsByName = existingPath
    ? [existingPath]
    : await db
        .select({ id: GameInfoTable.id })
        .from(GameInfoTable)
        .where(
          or(
            inArray(GameInfoTable.name, candidateNames),
            inArray(GameInfoTable.nameCn, candidateNames),
          ),
        )
        .limit(1)

  if (existsByName[0]) {
    if (normalizedProvider && normalizedExternalId) {
      await db
        .insert(GameIdMapTable)
        .values({
          gameId: existsByName[0].id,
          provider: normalizedProvider,
          externalId: normalizedExternalId,
        })
        .onConflictDoNothing({
          target: [GameIdMapTable.gameId, GameIdMapTable.provider, GameIdMapTable.externalId],
        })
    }
    return { gameId: existsByName[0].id, inserted: false }
  }

  let localizedCover = gameInfo.cover || ''
  if (localizedCover) {
    try {
      const localizedImages = await localizeGameImageFields({
        gameName: gameInfo.nameCn || gameInfo.name || uniqueName,
        releaseDate: gameInfo.date,
        cover: localizedCover,
      })
      if (localizedImages.cover) {
        localizedCover = localizedImages.cover
      }
    } catch {
      // 保留原始封面地址，避免因图片拉取超时导致游戏资料丢失
    }
  }

  const now = dayjs().toISOString()
  const inserted = await db
    .insert(GameInfoTable)
    .values({
      date: gameInfo.date || '',
      cover: localizedCover,
      icon: '',
      logo: '',
      bg: '',
      summary: gameInfo.summary || '',
      name: gameInfo.name || uniqueName,
      nameCn: gameInfo.nameCn || gameInfo.name || uniqueName,
      tags: (gameInfo.tags || []).join(','),
      nsfw: gameInfo.nsfw ? 1 : 0,
      ailases: (gameInfo.ailases || []).join(','),
      platforms: (gameInfo.platforms || []).join(','),
      gameType: gameInfo.gameType || '',
      gameEngine: gameInfo.gameEngine || '',
      music: gameInfo.music || '',
      script: gameInfo.script || '',
      graphic: gameInfo.graphic || '',
      originalPainter: gameInfo.originalPainter || '',
      animationProduction: gameInfo.animationProduction || '',
      developer: gameInfo.developer || '',
      publisher: gameInfo.publisher || '',
      programmer: gameInfo.programmer || '',
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: GameInfoTable.id })

  const gameId = inserted[0]?.id
  if (!gameId) {
    return { gameId: null, inserted: false }
  }

  await db.insert(GamePlayTable).values({
    gameId,
    exePath: exePath || '',
  })

  if (normalizedProvider && normalizedExternalId) {
    await db
      .insert(GameIdMapTable)
      .values({
        gameId,
        provider: normalizedProvider,
        externalId: normalizedExternalId,
      })
      .onConflictDoNothing({
        target: [GameIdMapTable.gameId, GameIdMapTable.provider, GameIdMapTable.externalId],
      })
  }

  const websites = [...(gameInfo.websites || []), ...(gameInfo.links || [])]
    .map((item) => {
      const entries = Object.entries(item)
      if (entries.length === 0) {
        return null
      }
      const [name, url] = entries[0]
      if (!name || !url) {
        return null
      }
      return { gameId, name, url }
    })
    .filter((item): item is { gameId: number; name: string; url: string } => item !== null)

  if (websites.length > 0) {
    await db.insert(relateWebsiteTable).values(websites)
  }

  return { gameId, inserted: true }
}

async function saveLocalGame(candidate: ScanCandidate): Promise<boolean> {
  const name = candidate.name.trim()
  if (!name || !candidate.exePath) throw new Error('没有找到可执行文件')

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: GamePlayTable.id })
      .from(GamePlayTable)
      .where(matchesExecutable(candidate.exePath))
      .limit(1)
    if (existing) return false

    const now = dayjs().toISOString()
    const [game] = await tx
      .insert(GameInfoTable)
      .values({
        name,
        nameCn: name,
        date: '',
        summary: '',
        tags: '',
        nsfw: 0,
        ailases: '',
        platforms: '',
        gameType: '',
        gameEngine: '',
        music: '',
        script: '',
        graphic: '',
        originalPainter: '',
        animationProduction: '',
        developer: '',
        publisher: '',
        programmer: '',
        createdAt: now,
        updatedAt: now,
      })
      .returning({ id: GameInfoTable.id })
    await tx.insert(GamePlayTable).values({ gameId: game.id, exePath: candidate.exePath })
    return true
  })
}

const syncCharactersIfNeeded = async (
  gameId: number,
  inserted: boolean,
  provider: string,
): Promise<number> => {
  if (!inserted) {
    const existingRows = await db
      .select({ total: count() })
      .from(CharacterTable)
      .where(eq(CharacterTable.gameId, gameId))
    if (Number(existingRows[0]?.total ?? 0) > 0) {
      return 0
    }
  }

  try {
    const syncResult = await syncVndbCharactersByGameId(gameId, {
      source: provider,
      saveImagesToLocal: true,
    })
    return syncResult.inserted + syncResult.updated
  } catch (error) {
    console.error('Scan character sync failed:', { gameId, provider, error })
    return 0
  }
}

async function clearPreviousScanErrors(
  scannerDirectory: string,
  partialTargetDirs: string[] | null,
): Promise<void> {
  const existingErrors = await db
    .select({ id: ScanErrorTable.id, directory: ScanErrorTable.directory })
    .from(ScanErrorTable)

  const targetNormSet = partialTargetDirs
    ? new Set(partialTargetDirs.map((dir) => normalizePathForCompare(dir)))
    : null

  const idsToDelete = existingErrors
    .filter((row) => {
      if (targetNormSet) {
        return targetNormSet.has(normalizePathForCompare(row.directory))
      }
      return isSubPathInsideRoot(scannerDirectory, row.directory)
    })
    .map((row) => row.id)

  if (idsToDelete.length > 0) {
    await db.delete(ScanErrorTable).where(inArray(ScanErrorTable.id, idsToDelete))
  }
}

async function resolveTargetCandidates(
  scanner: {
    directory: string
    scanMode: number | null
    scanLevel: number | null
    excludeDirs: string | null
  },
  selectedPaths: string[],
  excludes: string[],
  signal: AbortSignal,
): Promise<{ targets: ScanCandidate[]; invalidPathError?: string }> {
  if (selectedPaths.length === 0) {
    const allCandidates = await collectScanCandidates(
      scanner.directory,
      scanner.scanMode ?? 0,
      scanner.scanLevel ?? 0,
      excludes,
      signal,
    )
    return { targets: allCandidates }
  }

  for (const selectedPath of selectedPaths) {
    if (!isSubPathInsideRoot(scanner.directory, selectedPath)) {
      return {
        targets: [],
        invalidPathError: `子目录路径不在当前扫描目录内：${selectedPath}`,
      }
    }
  }

  const allCandidates = await collectScanCandidates(
    scanner.directory,
    scanner.scanMode ?? 0,
    scanner.scanLevel ?? 0,
    excludes,
    signal,
  )
  const candidateMap = new Map(
    allCandidates.map((item) => [normalizePathForCompare(item.dirPath), item]),
  )

  const seen = new Set<string>()
  const resolved: ScanCandidate[] = []
  for (const rawPath of selectedPaths) {
    const trimmed = rawPath.trim()
    const norm = normalizePathForCompare(trimmed)
    if (!norm || seen.has(norm)) {
      continue
    }
    seen.add(norm)

    const matched = candidateMap.get(norm)
    if (matched) {
      resolved.push(matched)
      continue
    }

    if (await isAccessibleDirectory(trimmed)) {
      const exePath = await findFirstExeInDir(trimmed)
      resolved.push({
        name: path.basename(trimmed) || trimmed,
        dirPath: trimmed,
        exePath,
      })
    }
  }

  return { targets: resolved }
}

const startScan = async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
  let registeredScannerId: number | null = null
  let registeredController: AbortController | null = null

  try {
    const { id } = await context.params
    const scannerId = Number(id)

    if (!Number.isInteger(scannerId) || scannerId <= 0) {
      return NextResponse.json({ error: '无效的扫描器 ID' }, { status: 400 })
    }

    await ensureScannerSchema()

    const body = (await req.json().catch(() => ({}))) as StartScanPayload
    const selectedPaths = Array.isArray(body.selectedPaths)
      ? body.selectedPaths
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter(Boolean)
      : []

    const rows = await db
      .select({
        id: ScannerTable.id,
        directory: ScannerTable.directory,
        provider: ScannerTable.provider,
        gameCount: ScannerTable.gameCount,
        scanMode: ScannerTable.scanMode,
        scanLevel: ScannerTable.scanLevel,
        excludeDirs: ScannerTable.excludeDirs,
        downloadCharacters: ScannerTable.downloadCharacters,
      })
      .from(ScannerTable)
      .where(eq(ScannerTable.id, scannerId))
      .limit(1)

    const scanner = rows[0]
    if (!scanner) {
      return NextResponse.json({ error: '扫描目录不存在' }, { status: 404 })
    }

    if (!isValidScanProvider(scanner.provider)) {
      return NextResponse.json({ error: `不支持的数据源：${scanner.provider}` }, { status: 400 })
    }

    const providerEnabled =
      scanner.provider !== 'local' &&
      (await isPlatformEnabledOnServer(scanner.provider, 'game-metadata').catch(() => false))

    const controller = registerRunningScan(scannerId)
    if (!controller) {
      return NextResponse.json({ error: '该扫描目录正在扫描中' }, { status: 409 })
    }
    registeredScannerId = scannerId
    registeredController = controller

    try {
      await fs.access(/*turbopackIgnore: true*/ scanner.directory)
    } catch {
      return NextResponse.json({ error: '扫描目录不存在或无法访问' }, { status: 400 })
    }

    const globalSettings = await readScanSettings()
    const excludes = mergeExcludePatterns(scanner.excludeDirs, globalSettings.excludePaths)
    const isPartialScan = selectedPaths.length > 0

    let targets: ScanCandidate[] = []
    try {
      const resolved = await resolveTargetCandidates(
        scanner,
        selectedPaths,
        excludes,
        controller.signal,
      )
      if (resolved.invalidPathError) {
        return NextResponse.json({ error: resolved.invalidPathError }, { status: 400 })
      }
      targets = resolved.targets
    } catch (error) {
      if (isAbortError(error) || controller.signal.aborted) {
        return NextResponse.json({
          data: {
            scannerId,
            scannedCount: 0,
            totalCount: 0,
            matchedCount: 0,
            addedCount: 0,
            skippedCount: 0,
            failedCount: 0,
            characterCount: 0,
            aborted: true,
          },
        })
      }
      throw error
    }

    await clearPreviousScanErrors(
      scanner.directory,
      isPartialScan ? targets.map((item) => item.dirPath) : null,
    )

    const shouldDownloadCharacters =
      Boolean(scanner.downloadCharacters) && Boolean(getCharacterProvider(scanner.provider))
    const totalCount = targets.length
    const nextGameCount = isPartialScan ? Math.max(scanner.gameCount ?? 0, totalCount) : totalCount
    let matchedCount = 0
    let addedCount = 0
    let skippedCount = 0
    let failedCount = 0
    let characterCount = 0
    let processed = 0
    let aborted = false

    await db
      .update(ScannerTable)
      .set({
        progress: !isPartialScan && totalCount === 0 ? 100 : 0,
        gameCount: nextGameCount,
        updatedAt: dayjs().toISOString(),
      })
      .where(eq(ScannerTable.id, scannerId))

    for (const candidate of targets) {
      if (controller.signal.aborted) {
        aborted = true
        break
      }

      const recordTimestamp = dayjs().toISOString()
      try {
        let matchedId: string | null = null
        let gameInfo: GameInfo | null = null
        if (providerEnabled) {
          try {
            matchedId = await searchGameIdByProvider(
              scanner.provider,
              candidate.name,
              controller.signal,
            )
            if (matchedId) {
              gameInfo = await fetchGameInfoByProvider(
                scanner.provider,
                matchedId,
                controller.signal,
              )
            }
          } catch (error) {
            if (isAbortError(error) || controller.signal.aborted) throw error
            console.warn('Scan metadata lookup failed:', { provider: scanner.provider, error })
          }
        }

        if (controller.signal.aborted) {
          aborted = true
          break
        }

        if (matchedId && gameInfo && (gameInfo.nameCn || gameInfo.name).trim()) {
          const saved = await saveGameInfo(gameInfo, scanner.provider, matchedId, candidate.exePath)
          matchedCount += 1
          if (saved.inserted) addedCount += 1
          else skippedCount += 1

          if (saved.gameId && shouldDownloadCharacters && !controller.signal.aborted) {
            characterCount += await syncCharactersIfNeeded(
              saved.gameId,
              saved.inserted,
              scanner.provider,
            )
          }
        } else if (await saveLocalGame(candidate)) {
          addedCount += 1
        } else {
          skippedCount += 1
        }
      } catch (error) {
        if (isAbortError(error) || controller.signal.aborted) {
          aborted = true
          break
        }
        failedCount += 1
        await db.insert(ScanErrorTable).values({
          directory: candidate.dirPath,
          error: `${candidate.name}: ${(error as Error).message || '扫描失败'}`,
          status: 0,
          createdAt: recordTimestamp,
          updatedAt: recordTimestamp,
        })
      }

      processed += 1
      if (controller.signal.aborted) {
        aborted = true
        break
      }

      const nextProgress =
        totalCount === 0 ? 100 : Math.min(100, Math.floor((processed / totalCount) * 100))

      await db
        .update(ScannerTable)
        .set({
          progress: nextProgress,
          gameCount: nextGameCount,
          updatedAt: dayjs().toISOString(),
        })
        .where(eq(ScannerTable.id, scannerId))
    }

    if (!aborted && totalCount === 0 && !isPartialScan) {
      await db
        .update(ScannerTable)
        .set({
          progress: 100,
          gameCount: 0,
          updatedAt: dayjs().toISOString(),
        })
        .where(eq(ScannerTable.id, scannerId))
    }

    return NextResponse.json({
      data: {
        scannerId,
        scannedCount: processed,
        totalCount,
        matchedCount,
        addedCount,
        skippedCount,
        failedCount,
        characterCount,
        aborted,
      },
    })
  } catch (error) {
    console.error('Start scanner failed:', error)
    return NextResponse.json({ error: (error as Error).message || '启动扫描失败' }, { status: 500 })
  } finally {
    if (registeredScannerId !== null && registeredController !== null) {
      finishRunningScan(registeredScannerId, registeredController)
    }
  }
}

export { startScan as POST }
