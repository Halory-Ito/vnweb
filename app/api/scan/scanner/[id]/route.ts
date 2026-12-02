import dayjs from 'dayjs'
import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { ScannerTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getCharacterProvider } from '@/lib/providers/characters'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'
import { normalizePathForCompare, parseExcludeDirs } from '@/lib/server/scan-fs'
import { isValidScanProvider, SCAN_PROVIDER_LABELS } from '@/lib/server/scan-providers'
import { isScanRunning } from '@/lib/server/scan-runtime'
import { ensureScannerSchema } from '@/lib/server/scanner-schema'

type UpdateScannerPayload = {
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

const updateScanner = async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
  try {
    await ensureScannerSchema()
    const { id } = await context.params
    const scannerId = Number(id)

    if (!Number.isInteger(scannerId) || scannerId <= 0) {
      return NextResponse.json({ error: '无效的扫描器 ID' }, { status: 400 })
    }

    if (isScanRunning(scannerId)) {
      return NextResponse.json({ error: '该目录正在扫描中，请先停止后再修改' }, { status: 409 })
    }

    const payload = (await req.json().catch(() => ({}))) as UpdateScannerPayload
    const directory = (payload.directory || '').trim()
    const provider = (payload.provider || '').trim()
    const scanMode = Number(payload.scanMode)
    const scanLevel = Number(payload.scanLevel ?? 0)

    if (!directory) {
      return NextResponse.json({ error: '扫描目录不能为空' }, { status: 400 })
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

    const allRows = await db
      .select({ id: ScannerTable.id, directory: ScannerTable.directory })
      .from(ScannerTable)

    const targetRow = allRows.find((row) => row.id === scannerId)
    if (!targetRow) {
      return NextResponse.json({ error: '扫描目录不存在' }, { status: 404 })
    }

    const normalizedIncomingDir = normalizePathForCompare(directory)
    const duplicated = allRows.some(
      (row) =>
        row.id !== scannerId && normalizePathForCompare(row.directory) === normalizedIncomingDir,
    )
    if (duplicated) {
      return NextResponse.json({ error: '该扫描目录已存在' }, { status: 400 })
    }

    const now = dayjs().toISOString()
    const updatePatch: {
      directory: string
      provider: string
      scanMode: number
      scanLevel: number
      excludeDirs?: string
      downloadCharacters?: number
      updatedAt: string
    } = {
      directory,
      provider,
      scanMode,
      scanLevel,
      updatedAt: now,
    }

    if (payload.excludeDirs !== undefined) {
      updatePatch.excludeDirs = normalizeExcludeDirsInput(payload.excludeDirs)
    }

    if (!getCharacterProvider(provider)) {
      updatePatch.downloadCharacters = 0
    } else if (payload.downloadCharacters !== undefined) {
      updatePatch.downloadCharacters = payload.downloadCharacters ? 1 : 0
    }

    const updated = await db
      .update(ScannerTable)
      .set(updatePatch)
      .where(eq(ScannerTable.id, scannerId))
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
        ...updated[0],
        downloadCharacters: Boolean(updated[0]?.downloadCharacters),
        isRunning: false,
      },
    })
  } catch (error) {
    console.error('Update scanner failed:', error)
    return NextResponse.json({ error: '更新扫描目录失败' }, { status: 500 })
  }
}

const deleteScanner = async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
  try {
    await ensureScannerSchema()
    const { id } = await context.params
    const scannerId = Number(id)

    if (!Number.isInteger(scannerId) || scannerId <= 0) {
      return NextResponse.json({ error: '无效的扫描器 ID' }, { status: 400 })
    }

    if (isScanRunning(scannerId)) {
      return NextResponse.json({ error: '该目录正在扫描中，请先停止后再删除' }, { status: 409 })
    }

    await db.delete(ScannerTable).where(eq(ScannerTable.id, scannerId))

    return NextResponse.json({
      data: {
        deleted: true,
        id: scannerId,
      },
    })
  } catch (error) {
    console.error('Delete scanner failed:', error)
    return NextResponse.json({ error: '删除扫描目录失败' }, { status: 500 })
  }
}

export { updateScanner as PATCH, deleteScanner as DELETE }
