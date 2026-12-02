import dayjs from 'dayjs'
import { count, desc } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { GameInfoTable, ScannerTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getCharacterProvider } from '@/lib/providers/characters'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'
import { normalizePathForCompare, parseExcludeDirs } from '@/lib/server/scan-fs'
import { isValidScanProvider, SCAN_PROVIDER_LABELS } from '@/lib/server/scan-providers'
import { isScanRunning } from '@/lib/server/scan-runtime'
import { ensureScannerSchema } from '@/lib/server/scanner-schema'

type CreateScannerPayload = {
  directory?: string
  provider?: string
  scanMode?: number
  scanLevel?: number
  excludeDirs?: string | string[]
  downloadCharacters?: boolean
}

const normalizeExcludeDirsInput = (value: string | string[] | undefined) => {
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean)
      .join(',')
  }
  return parseExcludeDirs(value).join(',')
}

const getScanners = async () => {
  try {
    await ensureScannerSchema()
    const [rows, totalRows] = await Promise.all([
      db
        .select({
          id: ScannerTable.id,
          directory: ScannerTable.directory,
          provider: ScannerTable.provider,
          progress: ScannerTable.progress,
          gameCount: ScannerTable.gameCount,
          scanMode: ScannerTable.scanMode,
          scanLevel: ScannerTable.scanLevel,
          excludeDirs: ScannerTable.excludeDirs,
          downloadCharacters: ScannerTable.downloadCharacters,
          createdAt: ScannerTable.createdAt,
          updatedAt: ScannerTable.updatedAt,
        })
        .from(ScannerTable)
        .orderBy(desc(ScannerTable.id)),
      db.select({ total: count() }).from(GameInfoTable),
    ])

    const data = rows.map((row) => ({
      ...row,
      downloadCharacters: Boolean(row.downloadCharacters),
      isRunning: isScanRunning(row.id),
    }))

    return NextResponse.json({
      data,
      meta: {
        totalGameCount: Number(totalRows[0]?.total ?? 0),
      },
    })
  } catch (error) {
    console.error('Get scanners failed:', error)
    return NextResponse.json({ error: '获取扫描目录列表失败' }, { status: 500 })
  }
}

const createScanner = async (req: NextRequest) => {
  try {
    await ensureScannerSchema()
    const payload = (await req.json().catch(() => ({}))) as CreateScannerPayload
    const directory = (payload.directory || '').trim()
    const provider = (payload.provider || '').trim()
    const scanMode = Number(payload.scanMode)
    const scanLevel = Number(payload.scanLevel ?? 0)
    const excludeDirs = normalizeExcludeDirsInput(payload.excludeDirs)
    const downloadCharacters =
      Boolean(payload.downloadCharacters) && Boolean(getCharacterProvider(provider)) ? 1 : 0

    if (!directory) {
      return NextResponse.json({ error: '扫描目录不能为空' }, { status: 400 })
    }

    if (!provider) {
      return NextResponse.json({ error: '数据源不能为空' }, { status: 400 })
    }

    if (!isValidScanProvider(provider)) {
      return NextResponse.json({ error: '数据源不合法' }, { status: 400 })
    }

    const enabled =
      provider === 'local' || (await isPlatformEnabledOnServer(provider, 'game-metadata'))
    if (!enabled) {
      return NextResponse.json(
        { error: `数据源 ${SCAN_PROVIDER_LABELS[provider]} 未在「设置 → 平台 → 游戏资料」中启用` },
        { status: 400 },
      )
    }

    if (!Number.isInteger(scanMode) || (scanMode !== 0 && scanMode !== 1)) {
      return NextResponse.json({ error: '扫描模式不合法' }, { status: 400 })
    }

    if (!Number.isInteger(scanLevel) || scanLevel < 0) {
      return NextResponse.json({ error: '扫描层级不合法' }, { status: 400 })
    }

    const normalizedIncomingDir = normalizePathForCompare(directory)
    const existingRows = await db
      .select({ id: ScannerTable.id, directory: ScannerTable.directory })
      .from(ScannerTable)

    const duplicated = existingRows.some(
      (row) => normalizePathForCompare(row.directory) === normalizedIncomingDir,
    )
    if (duplicated) {
      return NextResponse.json({ error: '该扫描目录已存在' }, { status: 400 })
    }

    const now = dayjs().toISOString()
    const inserted = await db
      .insert(ScannerTable)
      .values({
        directory,
        provider,
        scanMode,
        scanLevel,
        progress: 0,
        gameCount: 0,
        excludeDirs,
        downloadCharacters,
        createdAt: now,
        updatedAt: now,
      })
      .returning({
        id: ScannerTable.id,
        directory: ScannerTable.directory,
        provider: ScannerTable.provider,
        progress: ScannerTable.progress,
        gameCount: ScannerTable.gameCount,
        scanMode: ScannerTable.scanMode,
        scanLevel: ScannerTable.scanLevel,
        excludeDirs: ScannerTable.excludeDirs,
        downloadCharacters: ScannerTable.downloadCharacters,
        createdAt: ScannerTable.createdAt,
        updatedAt: ScannerTable.updatedAt,
      })

    return NextResponse.json({
      data: {
        ...inserted[0],
        downloadCharacters: Boolean(inserted[0]?.downloadCharacters),
        isRunning: false,
      },
    })
  } catch (error) {
    console.error('Create scanner failed:', error)
    return NextResponse.json({ error: '创建扫描目录失败' }, { status: 500 })
  }
}

export { getScanners as GET, createScanner as POST }
