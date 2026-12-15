import dayjs from 'dayjs'
import { eq, inArray } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'

import { ScanErrorTable, ScannerTable } from '@/db/schema'
import { normalizeScanGameId } from '@/features/scan/lib/scan-correction'
import { db } from '@/lib/drizzle'
import { getCharacterProvider } from '@/lib/providers/characters'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'
import {
  collectScanCandidates,
  readScanFolder,
  isAccessibleDirectory,
  isSubPathInsideRoot,
  mergeExcludePatterns,
  normalizePathForCompare,
  type ScanCandidate,
} from '@/lib/server/scan-fs'
import { alreadyImported, type PendingGame } from '@/lib/server/scan-import'
import { publishPreview } from '@/lib/server/scan-preview'
import {
  fetchGameInfoByProvider,
  isAbortError,
  isValidScanProvider,
  searchGameIdByProvider,
} from '@/lib/server/scan-providers'
import { finishRunningScan, registerRunningScan } from '@/lib/server/scan-runtime'
import { readScanSettings } from '@/lib/server/scan-settings'
import { ensureScannerSchema } from '@/lib/server/scanner-schema'
import { canSyncCharacters } from '@/lib/server/vndb-character-sync'

import type { ScanPreviewItem } from '@/features/scan/types'
type StartScanPayload = {
  selectedPaths?: string[]
  folder?: string
  correction?: unknown
}

const correctionSchema = z.object({
  mode: z.enum(['keyword', 'externalId']),
  value: z.string().trim().min(1).max(256),
  provider: z.string().min(1),
})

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

    if (scanner.provider === 'local')
      return NextResponse.json({ error: '请先编辑扫描目录并选择数据源' }, { status: 400 })
    if (!isValidScanProvider(scanner.provider)) {
      return NextResponse.json({ error: `不支持的数据源：${scanner.provider}` }, { status: 400 })
    }

    if (!(await isPlatformEnabledOnServer(scanner.provider, 'game-metadata'))) {
      return NextResponse.json({ error: '请先启用或更换扫描数据源' }, { status: 400 })
    }
    let keyword: string | undefined
    let correctedId: string | undefined
    if (body.correction !== undefined) {
      const parsed = correctionSchema.safeParse(body.correction)
      if (!parsed.success || selectedPaths.length !== 1) {
        return NextResponse.json({ error: '请为单个目录填写识别信息' }, { status: 400 })
      }
      const { provider, mode, value } = parsed.data
      if (provider !== scanner.provider) {
        return NextResponse.json({ error: '扫描数据源已变更，请重新打开失败列表' }, { status: 409 })
      }
      if (mode === 'keyword') keyword = value
      else {
        const normalized = normalizeScanGameId(provider, value)
        if (!normalized) return NextResponse.json({ error: '游戏 ID 格式不正确' }, { status: 400 })
        correctedId = normalized
      }
    }
    const controller = registerRunningScan(scannerId)
    if (!controller) {
      return NextResponse.json({ error: '该扫描目录正在扫描中' }, { status: 409 })
    }
    registeredScannerId = scannerId
    registeredController = controller

    if (!(await isAccessibleDirectory(scanner.directory))) {
      return NextResponse.json({ error: '扫描目录不存在或无法访问' }, { status: 400 })
    }

    const globalSettings = await readScanSettings()
    const excludes = mergeExcludePatterns(scanner.excludeDirs, globalSettings.excludePaths)
    const isPartialScan = selectedPaths.length > 0

    let targets: ScanCandidate[] = []
    try {
      if (body.folder !== undefined) {
        if (typeof body.folder !== 'string' || !isPartialScan || body.correction !== undefined)
          return NextResponse.json({ error: '请选择有效的扫描目录' }, { status: 400 })
        const folder = await readScanFolder(scanner.directory, body.folder, excludes).catch(
          () => null,
        )
        if (!folder)
          return NextResponse.json({ error: '目录无法访问，请刷新后重试' }, { status: 400 })
        const selected = new Set(selectedPaths)
        const roots = selected.has(folder.directory)
          ? [folder.directory]
          : folder.subdirs.filter((entry) => selected.has(entry.path)).map((entry) => entry.path)
        if (roots.length !== selected.size)
          return NextResponse.json({ error: '所选目录已失效，请刷新后重试' }, { status: 400 })
        for (const root of roots) {
          controller.signal.throwIfAborted()
          const games = await collectScanCandidates(
            root,
            scanner.scanMode ?? 0,
            excludes,
            controller.signal,
          )
          for (const game of games) targets.push(game)
        }
      } else {
        targets = await collectScanCandidates(
          scanner.directory,
          scanner.scanMode ?? 0,
          excludes,
          controller.signal,
        )
        if (isPartialScan) {
          const selected = new Set(selectedPaths.map(normalizePathForCompare))
          targets = targets.filter((item) => selected.has(normalizePathForCompare(item.dirPath)))
          if (targets.length !== selected.size)
            return NextResponse.json({ error: '所选目录已失效，请重新选择' }, { status: 400 })
        }
      }
    } catch (error) {
      if (isAbortError(error) || controller.signal.aborted) {
        return NextResponse.json({
          data: {
            scannerId,
            items: [],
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
      Boolean(scanner.downloadCharacters) &&
      Boolean(getCharacterProvider(scanner.provider)) &&
      (await canSyncCharacters(scanner.provider))
    const totalCount = targets.length
    const nextGameCount = isPartialScan ? Math.max(scanner.gameCount ?? 0, totalCount) : totalCount
    const items: ScanPreviewItem[] = []
    const games = new Map<string, PendingGame>()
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

      const previewId = randomUUID()
      const recordTimestamp = dayjs().toISOString()
      try {
        const provider = scanner.provider
        const externalId =
          correctedId ??
          (await searchGameIdByProvider(provider, keyword ?? candidate.name, controller.signal))
        if (!externalId) throw new Error('未匹配到游戏')
        const gameInfo = await fetchGameInfoByProvider(provider, externalId, controller.signal)
        controller.signal.throwIfAborted()
        const name = (gameInfo?.nameCn || gameInfo?.name || '').trim()
        if (!gameInfo || !name) throw new Error('未获取到游戏信息')
        const game = {
          scannerId,
          root: scanner.directory,
          provider,
          externalId,
          gameInfo,
          exePath: candidate.exePath,
          downloadCharacters: shouldDownloadCharacters,
        }
        const existing = await alreadyImported(game)
        if (!existing) games.set(previewId, game)
        items.push({
          id: previewId,
          directory: candidate.dirPath,
          provider,
          name,
          externalId,
          cover: gameInfo.cover || '',
          status: existing ? 'existing' : 'matched',
        })
      } catch (error) {
        if (isAbortError(error) || controller.signal.aborted) {
          aborted = true
          break
        }
        items.push({
          id: previewId,
          directory: candidate.dirPath,
          provider: scanner.provider,
          name: candidate.name,
          externalId: '',
          cover: '',
          status: 'failed',
          error: (error as Error).message || '刮削失败',
        })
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

    if (!aborted) publishPreview(games)
    return NextResponse.json({
      data: { scannerId, items: aborted ? [] : items, aborted },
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
