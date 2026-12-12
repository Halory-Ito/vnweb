import { inArray } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import fs from 'node:fs/promises'
import path from 'node:path'

import { ScannerTable, ScanErrorTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { ensureGameMagpieSchema } from '@/lib/server/game-magpie-schema'
import { ensureGameTrackingSchema } from '@/lib/server/game-tracking-schema'
import { importGame } from '@/lib/server/scan-import'
import { takePreview, discardPreview } from '@/lib/server/scan-preview'

import type { ScanImportResult } from '@/features/scan/types'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const ids: unknown = body?.ids
  if (!Array.isArray(ids) || !ids.length || !ids.every((id) => typeof id === 'string')) {
    return NextResponse.json({ error: '未选择游戏' }, { status: 400 })
  }
  const unique = [...new Set<string>(ids)]
  if (body.action === 'discard') {
    discardPreview(unique)
    return NextResponse.json({ data: null })
  }
  if (body.action !== 'confirm') return NextResponse.json({ error: '请确认导入' }, { status: 400 })
  const games = takePreview(unique)
  if (!games) return NextResponse.json({ error: '预览已过期或已处理，请重新扫描' }, { status: 409 })
  await ensureGameTrackingSchema()
  await ensureGameMagpieSchema()
  const result: ScanImportResult = {
    addedCount: 0,
    skippedCount: 0,
    failedCount: 0,
    characterCount: 0,
  }
  const scanners = await db
    .select()
    .from(ScannerTable)
    .where(inArray(ScannerTable.id, [...new Set(games.map((game) => game.scannerId))]))
  const byId = new Map(scanners.map((row) => [row.id, row]))
  for (const game of games) {
    try {
      const scanner = byId.get(game.scannerId)
      if (scanner?.directory !== game.root || scanner.provider !== game.provider)
        throw new Error('扫描目录或数据源已变更')
      if (!(await fs.lstat(/*turbopackIgnore: true*/ game.exePath)).isFile())
        throw new Error('可执行文件已变更')
      const characters = await importGame(game)
      if (characters === null) result.skippedCount++
      else {
        result.addedCount++
        result.characterCount += characters
      }
    } catch (error) {
      result.failedCount++
      const now = new Date().toISOString()
      await db
        .insert(ScanErrorTable)
        .values({
          directory: path.dirname(game.exePath),
          error: error instanceof Error ? error.message : '导入失败',
          status: 0,
          createdAt: now,
          updatedAt: now,
        })
        .catch((err) => console.error('Save import error failed', err))
    }
  }
  return NextResponse.json({ data: result })
}
