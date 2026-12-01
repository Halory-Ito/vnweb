import dayjs from 'dayjs'
import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { CGTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import {
  buildCgUpdateFields,
  cleanupUnusedCgImages,
  isValidCgUrl,
  normalizeCgRecord,
} from '@/lib/server/cg-storage'

const parseCgId = async (context: { params: Promise<{ id: string }> }) => {
  const { id: idParam } = await context.params
  const id = Number(idParam)
  return Number.isInteger(id) && id > 0 ? id : null
}

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const id = await parseCgId(context)
    if (!id) {
      return NextResponse.json({ error: '无效的 CG ID' }, { status: 400 })
    }

    const rows = await db.select().from(CGTable).where(eq(CGTable.id, id)).limit(1)
    if (!rows[0]) {
      return NextResponse.json({ error: 'CG 不存在' }, { status: 404 })
    }

    return NextResponse.json({ data: normalizeCgRecord(rows[0]) })
  } catch (error) {
    console.error('Fetch CG detail failed:', error)
    return NextResponse.json({ error: '获取 CG 详情失败' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const id = await parseCgId(context)
    if (!id) {
      return NextResponse.json({ error: '无效的 CG ID' }, { status: 400 })
    }

    const existingRows = await db
      .select({
        id: CGTable.id,
        url: CGTable.url,
        thumbnail: CGTable.thumbnail,
      })
      .from(CGTable)
      .where(eq(CGTable.id, id))
      .limit(1)

    const existing = existingRows[0]
    if (!existing) {
      return NextResponse.json({ error: 'CG 不存在' }, { status: 404 })
    }

    const payload = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const fields = buildCgUpdateFields(payload)
    if (!fields.url || !isValidCgUrl(fields.url)) {
      return NextResponse.json({ error: '请填写有效的图片地址' }, { status: 400 })
    }

    const updatedRows = await db
      .update(CGTable)
      .set({
        ...fields,
        updatedAt: dayjs().toISOString(),
      })
      .where(eq(CGTable.id, id))
      .returning()

    const updated = updatedRows[0]
    if (!updated) {
      return NextResponse.json({ error: '更新 CG 失败' }, { status: 500 })
    }

    const cleanupTargets: Array<{ url: string | null; thumbnail?: string | null }> = []
    if (existing.url && existing.url !== fields.url) {
      cleanupTargets.push({ url: existing.url })
    }
    if (existing.thumbnail && existing.thumbnail !== fields.thumbnail) {
      cleanupTargets.push({ url: null, thumbnail: existing.thumbnail })
    }
    if (cleanupTargets.length > 0) {
      await cleanupUnusedCgImages(cleanupTargets)
    }

    return NextResponse.json({ data: normalizeCgRecord(updated) })
  } catch (error) {
    console.error('Update CG failed:', error)
    return NextResponse.json({ error: '更新 CG 失败' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const id = await parseCgId(context)
    if (!id) {
      return NextResponse.json({ error: '无效的 CG ID' }, { status: 400 })
    }

    const existingRows = await db
      .select({
        id: CGTable.id,
        url: CGTable.url,
        thumbnail: CGTable.thumbnail,
      })
      .from(CGTable)
      .where(eq(CGTable.id, id))
      .limit(1)

    const existing = existingRows[0]
    if (!existing) {
      return NextResponse.json({ error: 'CG 不存在' }, { status: 404 })
    }

    await db.delete(CGTable).where(eq(CGTable.id, id))
    await cleanupUnusedCgImages([existing])

    return NextResponse.json({ data: { deleted: true } })
  } catch (error) {
    console.error('Delete CG failed:', error)
    return NextResponse.json({ error: '删除 CG 失败' }, { status: 500 })
  }
}
