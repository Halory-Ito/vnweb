import { and, desc, eq, lt, or, sql } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { GameInfoTable, GamePvMetadataTable, GamePvTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getPvConditions, getPvOptions } from '@/lib/server/pv-list'
import { ensurePvMetadataSchema, normalizePvMetadata } from '@/lib/server/pv-metadata'

const normalizeText = (value: unknown) => {
  if (typeof value !== 'string') {
    return ''
  }
  return value.trim()
}

const parsePositiveNumber = (value: string | null) => {
  if (!value) {
    return null
  }

  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null
  }

  return parsed
}

const getPvList = async (req: NextRequest) => {
  try {
    const keyword = normalizeText(req.nextUrl.searchParams.get('keyword'))
    const gameId = parsePositiveNumber(req.nextUrl.searchParams.get('gameId'))

    await ensurePvMetadataSchema()
    const params = req.nextUrl.searchParams
    if (params.get('options') === '1') return NextResponse.json({ data: await getPvOptions() })
    const cursor = parsePositiveNumber(params.get('cursor'))
    const limit = Math.min(parsePositiveNumber(params.get('limit')) ?? 0, 100)
    const conditions = await getPvConditions(params)
    if (cursor) conditions.push(lt(GamePvTable.id, cursor))

    if (gameId) {
      conditions.push(eq(GamePvTable.gameId, gameId))
    }

    if (keyword) {
      const matches = or(
        ...[GamePvTable.name, GamePvTable.url, GameInfoTable.name, GameInfoTable.nameCn].map(
          (column) => sql`instr(lower(${column}),lower(${keyword})) > 0`,
        ),
      )
      if (matches) conditions.push(matches)
    }
    const query = db
      .select({
        id: GamePvTable.id,
        gameId: GamePvTable.gameId,
        name: GamePvTable.name,
        url: GamePvTable.url,
        createdAt: GamePvTable.createdAt,
        updatedAt: GamePvTable.updatedAt,
        gameName: GameInfoTable.name,
        gameNameCn: GameInfoTable.nameCn,
        gameCover: GameInfoTable.cover,
        gameBg: GameInfoTable.bg,
        metadata: GamePvMetadataTable.metadata,
      })
      .from(GamePvTable)
      .innerJoin(GameInfoTable, eq(GamePvTable.gameId, GameInfoTable.id))
      .leftJoin(GamePvMetadataTable, eq(GamePvMetadataTable.pvId, GamePvTable.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(GamePvTable.id))

    const rows = await (limit ? query.limit(limit + 1) : query)
    const more = limit > 0 && rows.length > limit
    if (more) rows.pop()
    const total =
      limit && !cursor
        ? more
          ? (
              await db
                .select({ count: sql<number>`count(*)` })
                .from(GamePvTable)
                .innerJoin(GameInfoTable, eq(GamePvTable.gameId, GameInfoTable.id))
                .leftJoin(GamePvMetadataTable, eq(GamePvMetadataTable.pvId, GamePvTable.id))
                .where(and(...conditions))
            )[0].count
          : rows.length
        : undefined
    return NextResponse.json({
      data: { items: rows, total, nextCursor: more ? rows.at(-1)?.id : null },
    })
  } catch (error) {
    console.error('Get pv list failed:', error)
    return NextResponse.json({ error: 'Failed to get pv list' }, { status: 500 })
  }
}

const createPv = async (req: NextRequest) => {
  try {
    const payload = (await req.json().catch(() => ({}))) as {
      gameId?: number
      name?: string
      url?: string
      metadata?: unknown
    }

    const gameId = Number(payload.gameId)
    const name = normalizeText(payload.name)
    const url = normalizeText(payload.url)
    const metadata = normalizePvMetadata(payload.metadata)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: '无效的游戏 id' }, { status: 400 })
    }

    if (!name || !url) {
      return NextResponse.json({ error: '游戏、PV名称和链接不能为空' }, { status: 400 })
    }

    const game = await db
      .select({ id: GameInfoTable.id })
      .from(GameInfoTable)
      .where(eq(GameInfoTable.id, gameId))
      .limit(1)

    if (!game[0]) {
      return NextResponse.json({ error: '游戏不存在' }, { status: 404 })
    }

    const now = new Date().toISOString()
    if (metadata) await ensurePvMetadataSchema()
    const item = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(GamePvTable)
        .values({
          gameId,
          name,
          url,
          createdAt: now,
          updatedAt: now,
        })
        .returning({
          id: GamePvTable.id,
          gameId: GamePvTable.gameId,
          name: GamePvTable.name,
          url: GamePvTable.url,
          createdAt: GamePvTable.createdAt,
          updatedAt: GamePvTable.updatedAt,
        })

      if (metadata) await tx.insert(GamePvMetadataTable).values({ pvId: inserted.id, metadata })
      return inserted
    })

    return NextResponse.json({
      data: {
        item,
      },
    })
  } catch (error) {
    console.error('Create pv failed:', error)
    return NextResponse.json({ error: 'Failed to create pv' }, { status: 500 })
  }
}

export { getPvList as GET, createPv as POST }
