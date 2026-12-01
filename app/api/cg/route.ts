import dayjs from 'dayjs'
import { asc, desc, eq, inArray } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import path from 'node:path'

import { CGTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import {
  cleanupUnusedCgImages,
  downloadRemoteCgToLocal,
  ensureCgGameExists,
  getGameCgDedupeContext,
  isValidCgUrl,
  normalizeCgRecord,
  saveCgBufferToLocal,
} from '@/lib/server/cg-storage'

import type { CgRecord, CgUrlItemInput } from '@/types/cg'

const toTrimmedString = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

const toNullableDimension = (value: unknown) => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null
  }
  return Math.trunc(value)
}

const stripExtension = (fileName: string) => {
  const base = path.basename(fileName, path.extname(fileName)).trim()
  return base || 'CG'
}

export async function GET(request: NextRequest) {
  try {
    const gameIdParam = request.nextUrl.searchParams.get('gameId')
    const gameId = Number(gameIdParam)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: '无效的游戏 ID' }, { status: 400 })
    }

    const rows = await db
      .select()
      .from(CGTable)
      .where(eq(CGTable.gameId, gameId))
      .orderBy(asc(CGTable.sortOrder), desc(CGTable.id))

    return NextResponse.json({
      data: {
        items: rows.map(normalizeCgRecord),
      },
    })
  } catch (error) {
    console.error('Fetch CG list failed:', error)
    return NextResponse.json({ error: '获取 CG 列表失败' }, { status: 500 })
  }
}

async function handleMultipartUpload(request: NextRequest) {
  const formData = await request.formData()
  const gameId = Number(formData.get('gameId'))
  if (!Number.isInteger(gameId) || gameId <= 0) {
    return NextResponse.json({ error: '请选择有效的游戏' }, { status: 400 })
  }

  if (!(await ensureCgGameExists(gameId))) {
    return NextResponse.json({ error: '所选游戏不存在' }, { status: 404 })
  }

  const category = toTrimmedString(formData.get('category')) || 'cg'
  const source = toTrimmedString(formData.get('source')) || '本地上传'
  const description = toTrimmedString(formData.get('description'))

  const rawFiles = [...formData.getAll('files'), ...formData.getAll('file')].filter(
    (entry): entry is File => entry instanceof File,
  )

  if (!rawFiles.length) {
    return NextResponse.json({ error: '请选择至少一张图片文件' }, { status: 400 })
  }

  const { existingUrls, nextSortOrder } = await getGameCgDedupeContext(gameId)
  let sortOrder = nextSortOrder
  const now = dayjs().toISOString()

  const insertedItems: CgRecord[] = []
  let skipped = 0
  let failed = 0

  for (const file of rawFiles) {
    try {
      if (file.type && !file.type.startsWith('image/')) {
        failed += 1
        continue
      }
      const buffer = Buffer.from(await file.arrayBuffer())
      const fallbackExt = path.extname(file.name)
      const saved = await saveCgBufferToLocal(gameId, buffer, fallbackExt)

      if (existingUrls.has(saved.url)) {
        skipped += 1
        continue
      }

      const [created] = await db
        .insert(CGTable)
        .values({
          gameId,
          name: stripExtension(file.name),
          url: saved.url,
          thumbnail: '',
          category,
          description,
          source,
          width: saved.width,
          height: saved.height,
          fileSize: saved.fileSize,
          sortOrder: sortOrder++,
          createdAt: now,
          updatedAt: now,
        })
        .returning()

      if (created) {
        existingUrls.add(saved.url)
        insertedItems.push(normalizeCgRecord(created))
      }
    } catch {
      failed += 1
    }
  }

  return NextResponse.json({
    data: {
      items: insertedItems,
      inserted: insertedItems.length,
      skipped,
      failed,
    },
  })
}

async function handleJsonImport(request: NextRequest) {
  const payload = (await request.json().catch(() => ({}))) as {
    gameId?: unknown
    items?: unknown
    saveToLocal?: unknown
  }

  const gameId = Number(payload.gameId)
  if (!Number.isInteger(gameId) || gameId <= 0) {
    return NextResponse.json({ error: '请选择有效的游戏' }, { status: 400 })
  }

  if (!(await ensureCgGameExists(gameId))) {
    return NextResponse.json({ error: '所选游戏不存在' }, { status: 404 })
  }

  const rawItems = Array.isArray(payload.items) ? (payload.items as CgUrlItemInput[]) : []
  if (!rawItems.length) {
    return NextResponse.json({ error: '请提供至少一条 CG 图片链接' }, { status: 400 })
  }

  const saveToLocal = Boolean(payload.saveToLocal)
  const { existingUrls, nextSortOrder } = await getGameCgDedupeContext(gameId)
  let sortOrder = nextSortOrder
  const now = dayjs().toISOString()

  const insertedItems: CgRecord[] = []
  let skipped = 0
  let failed = 0

  for (const item of rawItems) {
    if (!item || typeof item !== 'object') {
      failed += 1
      continue
    }

    const rawUrl = toTrimmedString(item.url)
    if (!isValidCgUrl(rawUrl)) {
      failed += 1
      continue
    }

    let finalUrl = rawUrl
    let thumbnail = toTrimmedString(item.thumbnail)
    let width = toNullableDimension(item.width)
    let height = toNullableDimension(item.height)
    let fileSize: number | null = null

    if (saveToLocal && /^https?:\/\//i.test(rawUrl)) {
      try {
        const saved = await downloadRemoteCgToLocal(gameId, rawUrl)
        finalUrl = saved.url
        thumbnail = ''
        width = saved.width ?? width
        height = saved.height ?? height
        fileSize = saved.fileSize
      } catch {
        failed += 1
        continue
      }
    }

    if (existingUrls.has(finalUrl)) {
      skipped += 1
      continue
    }

    const [created] = await db
      .insert(CGTable)
      .values({
        gameId,
        name: toTrimmedString(item.name),
        url: finalUrl,
        thumbnail,
        category: toTrimmedString(item.category) || 'cg',
        description: toTrimmedString(item.description),
        source: toTrimmedString(item.source),
        width,
        height,
        fileSize,
        sortOrder: sortOrder++,
        createdAt: now,
        updatedAt: now,
      })
      .returning()

    if (created) {
      existingUrls.add(finalUrl)
      insertedItems.push(normalizeCgRecord(created))
    }
  }

  return NextResponse.json({
    data: {
      items: insertedItems,
      inserted: insertedItems.length,
      skipped,
      failed,
    },
  })
}

export async function POST(request: NextRequest) {
  try {
    const contentType = (request.headers.get('content-type') || '').toLowerCase()
    if (contentType.includes('multipart/form-data')) {
      return await handleMultipartUpload(request)
    }
    return await handleJsonImport(request)
  } catch (error) {
    console.error('Create CG failed:', error)
    return NextResponse.json({ error: '添加 CG 失败' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const payload = (await request.json().catch(() => ({}))) as {
      ids?: unknown
      category?: unknown
    }
    const rawIds = Array.isArray(payload.ids) ? payload.ids : []
    const ids = Array.from(
      new Set(
        rawIds.map((item) => Number(item)).filter((item) => Number.isInteger(item) && item > 0),
      ),
    )

    if (!ids.length) {
      return NextResponse.json({ error: '请选择要修改的 CG' }, { status: 400 })
    }

    const category = toTrimmedString(payload.category)
    const updatedRows = await db
      .update(CGTable)
      .set({
        category,
        updatedAt: dayjs().toISOString(),
      })
      .where(inArray(CGTable.id, ids))
      .returning({ id: CGTable.id })

    return NextResponse.json({ data: { updatedCount: updatedRows.length } })
  } catch (error) {
    console.error('Batch update CG failed:', error)
    return NextResponse.json({ error: '批量更新 CG 分类失败' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const payload = (await request.json().catch(() => ({}))) as {
      ids?: unknown
      gameId?: unknown
      clearAll?: unknown
    }

    if (payload.clearAll) {
      const gameId = Number(payload.gameId)
      if (!Number.isInteger(gameId) || gameId <= 0) {
        return NextResponse.json({ error: '无效的游戏 ID' }, { status: 400 })
      }

      const existingRows = await db
        .select({
          id: CGTable.id,
          url: CGTable.url,
          thumbnail: CGTable.thumbnail,
        })
        .from(CGTable)
        .where(eq(CGTable.gameId, gameId))

      if (!existingRows.length) {
        return NextResponse.json({ data: { deletedCount: 0 } })
      }

      await db.delete(CGTable).where(eq(CGTable.gameId, gameId))
      await cleanupUnusedCgImages(existingRows)

      return NextResponse.json({ data: { deletedCount: existingRows.length } })
    }

    const rawIds = Array.isArray(payload.ids) ? payload.ids : []
    const ids = Array.from(
      new Set(
        rawIds.map((item) => Number(item)).filter((item) => Number.isInteger(item) && item > 0),
      ),
    )

    if (!ids.length) {
      return NextResponse.json({ error: '请选择要删除的 CG' }, { status: 400 })
    }

    const existingRows = await db
      .select({
        id: CGTable.id,
        url: CGTable.url,
        thumbnail: CGTable.thumbnail,
      })
      .from(CGTable)
      .where(inArray(CGTable.id, ids))

    if (!existingRows.length) {
      return NextResponse.json({ data: { deletedCount: 0 } })
    }

    await db.delete(CGTable).where(inArray(CGTable.id, ids))
    await cleanupUnusedCgImages(existingRows)

    return NextResponse.json({ data: { deletedCount: existingRows.length } })
  } catch (error) {
    console.error('Delete CGs failed:', error)
    return NextResponse.json({ error: '删除 CG 失败' }, { status: 500 })
  }
}
