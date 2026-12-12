import { desc, eq, inArray, ne, sql } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { GameInfoTable, GameOstSongsTable, GameOstTable } from '@/db/schema'
import { db } from '@/lib/drizzle'

const normalizeText = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

const parsePositiveInt = (value: string | null) => {
  if (!value) return null
  const num = Number(value)
  return Number.isInteger(num) && num > 0 ? num : null
}

export async function GET(request: NextRequest) {
  try {
    const lyricId = parsePositiveInt(request.nextUrl.searchParams.get('lyricId'))
    if (lyricId) {
      const [row] = await db
        .select({ text: GameOstSongsTable.lyricsText })
        .from(GameOstSongsTable)
        .where(eq(GameOstSongsTable.id, lyricId))
        .limit(1)
      return new NextResponse(row?.text ?? '', {
        status: row ? 200 : 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    }
    const compact = request.nextUrl.searchParams.get('compact') === '1'
    const scope = request.nextUrl.searchParams.get('scope')
    if (scope === 'all') {
      const excludeOstId = parsePositiveInt(request.nextUrl.searchParams.get('excludeOstId'))

      const albumRows = await db
        .select({
          id: GameOstTable.id,
          gameId: GameOstTable.gameId,
          name: GameOstTable.name,
          cover: GameOstTable.cover,
          resource: GameOstTable.resource,
          gameName: GameInfoTable.name,
          gameNameCn: GameInfoTable.nameCn,
        })
        .from(GameOstTable)
        .leftJoin(GameInfoTable, eq(GameOstTable.gameId, GameInfoTable.id))
        .where(excludeOstId ? ne(GameOstTable.id, excludeOstId) : undefined)
        .orderBy(desc(GameOstTable.id))

      const albumIds = albumRows.map((row) => row.id)
      const songRows =
        albumIds.length > 0
          ? await db
              .select({
                id: GameOstSongsTable.id,
                gameId: GameOstSongsTable.gameId,
                ostId: GameOstSongsTable.ostId,
                name: GameOstSongsTable.name,
                url: GameOstSongsTable.url,
                mediaType: GameOstSongsTable.mediaType,
                lyricsText: GameOstSongsTable.lyricsText,
                lyricsPath: GameOstSongsTable.lyricsPath,
                createdAt: GameOstSongsTable.createdAt,
                updatedAt: GameOstSongsTable.updatedAt,
              })
              .from(GameOstSongsTable)
              .where(inArray(GameOstSongsTable.ostId, albumIds))
              .orderBy(GameOstSongsTable.ostId, GameOstSongsTable.id)
          : []

      const albums = albumRows.map((row) => ({
        id: row.id,
        gameId: row.gameId,
        name: row.name,
        cover: row.cover,
        resource: row.resource ?? '',
        gameName: row.gameName ?? '',
        gameNameCn: row.gameNameCn ?? '',
      }))

      return NextResponse.json({
        data: {
          items: songRows,
          albums,
        },
      })
    }

    const idsParam = request.nextUrl.searchParams.get('ids')
    if (idsParam !== null) {
      const rawParts = idsParam
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)

      if (rawParts.length === 0) {
        return NextResponse.json({ data: { items: [], albums: {} } })
      }

      const parsedIds = [...new Set(rawParts.map(Number))]
      if (parsedIds.length > 100 || parsedIds.some((id) => !Number.isInteger(id) || id <= 0)) {
        return NextResponse.json({ error: 'Invalid ids parameter' }, { status: 400 })
      }

      const rows = await db
        .select({
          id: GameOstSongsTable.id,
          gameId: GameOstSongsTable.gameId,
          ostId: GameOstSongsTable.ostId,
          name: GameOstSongsTable.name,
          url: GameOstSongsTable.url,
          mediaType: GameOstSongsTable.mediaType,
          lyricsText: GameOstSongsTable.lyricsText,
          lyricsPath: GameOstSongsTable.lyricsPath,
          createdAt: GameOstSongsTable.createdAt,
          updatedAt: GameOstSongsTable.updatedAt,
        })
        .from(GameOstSongsTable)
        .where(inArray(GameOstSongsTable.id, parsedIds))

      const byId = new Map(rows.map((song) => [song.id, song]))
      const items = parsedIds
        .map((id) => byId.get(id))
        .filter((song): song is (typeof rows)[number] => Boolean(song))

      const ostIds = [...new Set(items.map((song) => song.ostId))]
      const albums: Record<number, { name: string; cover: string; resource: string }> = {}
      if (ostIds.length > 0) {
        const albumRows = await db
          .select({
            id: GameOstTable.id,
            name: GameOstTable.name,
            cover: GameOstTable.cover,
            resource: GameOstTable.resource,
          })
          .from(GameOstTable)
          .where(inArray(GameOstTable.id, ostIds))

        for (const album of albumRows) {
          albums[album.id] = {
            name: album.name,
            cover: album.cover,
            resource: album.resource ?? '',
          }
        }
      }

      return NextResponse.json({ data: { items, albums } })
    }

    const ostId = request.nextUrl.searchParams.get('ostId')

    if (!ostId) {
      return NextResponse.json({ error: 'Missing ostId parameter' }, { status: 400 })
    }

    const parsedOstId = Number(ostId)
    if (!Number.isInteger(parsedOstId) || parsedOstId <= 0) {
      return NextResponse.json({ error: 'Invalid ostId' }, { status: 400 })
    }

    const songs = await db
      .select({
        id: GameOstSongsTable.id,
        gameId: GameOstSongsTable.gameId,
        ostId: GameOstSongsTable.ostId,
        name: GameOstSongsTable.name,
        url: GameOstSongsTable.url,
        mediaType: GameOstSongsTable.mediaType,
        lyricsText: compact ? sql<string>`''` : GameOstSongsTable.lyricsText,
        hasInlineLyrics:
          sql<boolean>`length(trim(coalesce(${GameOstSongsTable.lyricsText},'')))>0`.mapWith(
            Boolean,
          ),
        lyricsPath: GameOstSongsTable.lyricsPath,
        createdAt: GameOstSongsTable.createdAt,
        updatedAt: GameOstSongsTable.updatedAt,
      })
      .from(GameOstSongsTable)
      .where(eq(GameOstSongsTable.ostId, parsedOstId))
      .orderBy(GameOstSongsTable.id)

    return NextResponse.json({
      data: {
        items: songs,
      },
    })
  } catch (error) {
    console.error('Get ost songs failed:', error)
    return NextResponse.json({ error: 'Failed to get ost songs' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      gameId?: number
      ostId?: number
      name?: string
      url?: string
      mediaType?: string
      lyricsText?: string
      lyricsPath?: string
      songs?: Array<{
        name?: string
        url?: string
        mediaType?: string
        lyricsText?: string
        lyricsPath?: string
      }>
    } | null

    if (!body) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
    }

    const ostId = Number(body.ostId)
    if (!Number.isInteger(ostId) || ostId <= 0) {
      return NextResponse.json({ error: '无效的 OST id' }, { status: 400 })
    }

    const ostRow = await db
      .select({ id: GameOstTable.id, gameId: GameOstTable.gameId })
      .from(GameOstTable)
      .where(eq(GameOstTable.id, ostId))
      .limit(1)

    if (!ostRow[0]) {
      return NextResponse.json({ error: 'OST 不存在' }, { status: 404 })
    }

    const rawGameId = body.gameId
    const gameId =
      typeof rawGameId === 'number' && Number.isInteger(rawGameId) && rawGameId >= 0
        ? rawGameId
        : ostRow[0].gameId

    if (Array.isArray(body.songs)) {
      const normalizedSongs = body.songs
        .map((song) => ({
          gameId,
          ostId,
          name: normalizeText(song.name),
          url: normalizeText(song.url),
          mediaType: normalizeText(song.mediaType),
          lyricsText: normalizeText(song.lyricsText),
          lyricsPath: normalizeText(song.lyricsPath),
        }))
        .filter((song) => Boolean(song.name && song.url))

      if (normalizedSongs.length === 0) {
        return NextResponse.json({ error: '请至少提供一首有效曲目' }, { status: 400 })
      }

      const items = await db.transaction(async (tx) =>
        tx.insert(GameOstSongsTable).values(normalizedSongs).returning(),
      )

      return NextResponse.json({ data: { items } })
    }

    const name = normalizeText(body.name)
    const url = normalizeText(body.url)
    const mediaType = normalizeText(body.mediaType)
    const lyricsText = normalizeText(body.lyricsText)
    const lyricsPath = normalizeText(body.lyricsPath)

    if (!name || !url) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const result = await db
      .insert(GameOstSongsTable)
      .values({
        gameId,
        ostId,
        name,
        url,
        mediaType,
        lyricsText,
        lyricsPath,
      })
      .returning()

    return NextResponse.json({ data: { item: result[0] } })
  } catch (error) {
    console.error('Create ost song failed:', error)
    return NextResponse.json({ error: 'Failed to create ost song' }, { status: 500 })
  }
}
