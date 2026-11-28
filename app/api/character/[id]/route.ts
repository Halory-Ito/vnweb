import dayjs from 'dayjs'
import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { CharacterTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import {
  buildCharacterWriteFields,
  cleanupUnusedCharacterImages,
  normalizeCharacterRecord,
} from '@/lib/server/character-image-cleanup'

const parseCharacterId = async (context: { params: Promise<{ id: string }> }) => {
  const { id: idParam } = await context.params
  const id = Number(idParam)
  return Number.isInteger(id) && id > 0 ? id : null
}

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const id = await parseCharacterId(context)
    if (!id) {
      return NextResponse.json({ error: '无效的角色 ID' }, { status: 400 })
    }

    const rows = await db.select().from(CharacterTable).where(eq(CharacterTable.id, id)).limit(1)
    if (!rows[0]) {
      return NextResponse.json({ error: '角色不存在' }, { status: 404 })
    }

    return NextResponse.json({ data: normalizeCharacterRecord(rows[0]) })
  } catch (error) {
    console.error('Fetch character detail failed:', error)
    return NextResponse.json({ error: '获取角色详情失败' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const id = await parseCharacterId(context)
    if (!id) {
      return NextResponse.json({ error: '无效的角色 ID' }, { status: 400 })
    }

    const existingRows = await db
      .select({
        id: CharacterTable.id,
        gameId: CharacterTable.gameId,
        imageUrl: CharacterTable.imageUrl,
      })
      .from(CharacterTable)
      .where(eq(CharacterTable.id, id))
      .limit(1)

    const existing = existingRows[0]
    if (!existing) {
      return NextResponse.json({ error: '角色不存在' }, { status: 404 })
    }

    const payload = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const fields = buildCharacterWriteFields(payload)
    if (!fields.name) {
      return NextResponse.json({ error: '角色名称不能为空' }, { status: 400 })
    }

    const updatedRows = await db
      .update(CharacterTable)
      .set({
        ...fields,
        updatedAt: dayjs().toISOString(),
      })
      .where(eq(CharacterTable.id, id))
      .returning()

    const updated = updatedRows[0]
    if (!updated) {
      return NextResponse.json({ error: '更新角色失败' }, { status: 500 })
    }

    if (existing.imageUrl && existing.imageUrl !== fields.imageUrl) {
      await cleanupUnusedCharacterImages([existing])
    }

    return NextResponse.json({ data: normalizeCharacterRecord(updated) })
  } catch (error) {
    console.error('Update character failed:', error)
    return NextResponse.json({ error: '更新角色失败' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const id = await parseCharacterId(context)
    if (!id) {
      return NextResponse.json({ error: '无效的角色 ID' }, { status: 400 })
    }

    const existingRows = await db
      .select({
        id: CharacterTable.id,
        gameId: CharacterTable.gameId,
        imageUrl: CharacterTable.imageUrl,
      })
      .from(CharacterTable)
      .where(eq(CharacterTable.id, id))
      .limit(1)

    const existing = existingRows[0]
    if (!existing) {
      return NextResponse.json({ error: '角色不存在' }, { status: 404 })
    }

    await db.delete(CharacterTable).where(eq(CharacterTable.id, id))
    await cleanupUnusedCharacterImages([existing])

    return NextResponse.json({ data: { deleted: true } })
  } catch (error) {
    console.error('Delete character failed:', error)
    return NextResponse.json({ error: '删除角色失败' }, { status: 500 })
  }
}
