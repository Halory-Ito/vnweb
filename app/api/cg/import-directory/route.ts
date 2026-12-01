import dayjs from 'dayjs'
import { NextRequest, NextResponse } from 'next/server'
import fs from 'node:fs/promises'
import path from 'node:path'

import { CGTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import {
  ensureCgGameExists,
  getGameCgDedupeContext,
  saveCgBufferToLocal,
  scanCgImageFilesInDirectory,
} from '@/lib/server/cg-storage'

import type { CgImportDirectoryRequest } from '@/types/cg'

const toTrimmedString = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json().catch(() => ({}))) as Partial<CgImportDirectoryRequest>
    const gameId = Number(payload.gameId)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: '请选择有效的游戏' }, { status: 400 })
    }

    if (!(await ensureCgGameExists(gameId))) {
      return NextResponse.json({ error: '所选游戏不存在' }, { status: 404 })
    }

    const directory = toTrimmedString(payload.directory)
    const recursive = Boolean(payload.recursive)
    const category = toTrimmedString(payload.category) || 'cg'
    const source = toTrimmedString(payload.source) || '目录导入'

    const { files, truncated } = await scanCgImageFilesInDirectory(directory, recursive)
    const { existingUrls, nextSortOrder } = await getGameCgDedupeContext(gameId)
    let sortOrder = nextSortOrder
    const now = dayjs().toISOString()

    let inserted = 0
    let skipped = 0
    let failed = 0

    for (const filePath of files) {
      try {
        const buffer = await fs.readFile(/*turbopackIgnore: true*/ filePath)
        const ext = path.extname(filePath)
        const saved = await saveCgBufferToLocal(gameId, buffer, ext)

        if (existingUrls.has(saved.url)) {
          skipped += 1
          continue
        }

        const name = path.basename(filePath, ext).trim() || 'CG'
        await db.insert(CGTable).values({
          gameId,
          name,
          url: saved.url,
          thumbnail: '',
          category,
          description: '',
          source,
          width: saved.width,
          height: saved.height,
          fileSize: saved.fileSize,
          sortOrder: sortOrder++,
          createdAt: now,
          updatedAt: now,
        })

        existingUrls.add(saved.url)
        inserted += 1
      } catch {
        failed += 1
      }
    }

    return NextResponse.json({
      data: {
        total: files.length,
        inserted,
        skipped,
        failed,
        truncated,
      },
    })
  } catch (error) {
    console.error('Import CG directory failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '从目录导入 CG 失败' },
      { status: 500 },
    )
  }
}
