import dayjs from 'dayjs'
import { eq, inArray } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { CharacterTable, GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import {
  buildCharacterWriteFields,
  cleanupUnusedCharacterImages,
  normalizeCharacterRecord,
} from '@/lib/server/character-image-cleanup'

export async function GET(request: NextRequest) {
  try {
    const gameIdParam = request.nextUrl.searchParams.get('gameId')
    const gameId = Number(gameIdParam)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: 'Invalid game id' }, { status: 400 })
    }

    const characters = await db
      .select({
        id: CharacterTable.id,
        gameId: CharacterTable.gameId,
        vndbId: CharacterTable.vndbId,
        name: CharacterTable.name,
        original: CharacterTable.original,
        description: CharacterTable.description,
        imageUrl: CharacterTable.imageUrl,
        bloodType: CharacterTable.bloodType,
        height: CharacterTable.height,
        weight: CharacterTable.weight,
        bust: CharacterTable.bust,
        waist: CharacterTable.waist,
        hips: CharacterTable.hips,
        age: CharacterTable.age,
        birthdayMonth: CharacterTable.birthdayMonth,
        birthdayDay: CharacterTable.birthdayDay,
        sex: CharacterTable.sex,
        gender: CharacterTable.gender,
      })
      .from(CharacterTable)
      .where(eq(CharacterTable.gameId, gameId))
      .orderBy(CharacterTable.vndbId)

    return NextResponse.json(characters)
  } catch (error) {
    console.error('Fetch characters error:', error)
    return NextResponse.json({ error: 'Failed to fetch characters' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const gameId = Number(payload.gameId)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: '请选择有效的游戏' }, { status: 400 })
    }

    const fields = buildCharacterWriteFields(payload)
    if (!fields.name) {
      return NextResponse.json({ error: '角色名称不能为空' }, { status: 400 })
    }

    const gameRows = await db
      .select({ id: GameInfoTable.id })
      .from(GameInfoTable)
      .where(eq(GameInfoTable.id, gameId))
      .limit(1)

    if (!gameRows[0]) {
      return NextResponse.json({ error: '所选游戏不存在' }, { status: 404 })
    }

    const now = dayjs().toISOString()
    const vndbId = `custom-${Date.now()}${Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0')}`

    const insertedRows = await db
      .insert(CharacterTable)
      .values({
        gameId,
        vndbId,
        ...fields,
        createdAt: now,
        updatedAt: now,
      })
      .returning()

    const created = insertedRows[0]
    if (!created) {
      return NextResponse.json({ error: '创建角色失败' }, { status: 500 })
    }

    return NextResponse.json({ data: normalizeCharacterRecord(created) }, { status: 201 })
  } catch (error) {
    console.error('Create character failed:', error)
    return NextResponse.json({ error: '创建角色失败' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const payload = (await request.json().catch(() => ({}))) as { ids?: unknown }
    const rawIds = Array.isArray(payload.ids) ? payload.ids : []
    const ids = Array.from(
      new Set(
        rawIds.map((item) => Number(item)).filter((item) => Number.isInteger(item) && item > 0),
      ),
    )

    if (!ids.length) {
      return NextResponse.json({ error: '请选择要删除的角色' }, { status: 400 })
    }

    const existingRows = await db
      .select({
        id: CharacterTable.id,
        gameId: CharacterTable.gameId,
        imageUrl: CharacterTable.imageUrl,
      })
      .from(CharacterTable)
      .where(inArray(CharacterTable.id, ids))

    if (!existingRows.length) {
      return NextResponse.json({ data: { deletedCount: 0 } })
    }

    await db.delete(CharacterTable).where(inArray(CharacterTable.id, ids))
    await cleanupUnusedCharacterImages(existingRows)

    return NextResponse.json({ data: { deletedCount: existingRows.length } })
  } catch (error) {
    console.error('Batch delete characters failed:', error)
    return NextResponse.json({ error: '批量删除角色失败' }, { status: 500 })
  }
}
