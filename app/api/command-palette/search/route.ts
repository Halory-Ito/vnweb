import { and, desc, eq, isNull, ne, or, sql } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import {
  CharacterTable,
  GameGuideTable,
  GameInfoTable,
  GameMemoryTable,
  GameOstTable,
  GamePlayTable,
  GameQuoteTable,
  RecentVisitTable,
} from '@/db/schema'
import { db } from '@/lib/drizzle'

const MAX_QUERY_LENGTH = 100
const GROUP_LIMIT = 6
const RECENT_LIMIT = 5

function escapeLikePattern(value: string): string {
  return value.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_')
}

function getGameDisplayTitle(nameCn: string | null | undefined, name: string): string {
  const cn = (nameCn ?? '').trim()
  return cn || name.trim()
}

function truncateText(text: string, maxLength = 56): string {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (normalized.length <= maxLength) return normalized
  return `${normalized.slice(0, maxLength)}…`
}

async function handleRandomGame(includeNsfw: boolean) {
  const whereClause = includeNsfw ? undefined : ne(GameInfoTable.nsfw, 1)
  const rows = await db
    .select({
      id: GameInfoTable.id,
      name: GameInfoTable.name,
      nameCn: GameInfoTable.nameCn,
      developer: GameInfoTable.developer,
    })
    .from(GameInfoTable)
    .where(whereClause)
    .orderBy(sql`RANDOM()`)
    .limit(1)

  const picked = rows[0]
  if (!picked) {
    return NextResponse.json({ data: { game: null } })
  }

  return NextResponse.json({
    data: {
      game: {
        id: picked.id,
        title: getGameDisplayTitle(picked.nameCn, picked.name),
        developer: picked.developer || '',
        href: `/game/info/${picked.id}`,
      },
    },
  })
}

async function getRecentOverview(includeNsfw: boolean) {
  const nsfwFilter = includeNsfw ? undefined : ne(GameInfoTable.nsfw, 1)

  const recentGameRows = await db
    .select({
      id: GameInfoTable.id,
      name: GameInfoTable.name,
      nameCn: GameInfoTable.nameCn,
      developer: GameInfoTable.developer,
      exePath: GamePlayTable.exePath,
      lastLaunchedAt: GamePlayTable.lastLaunchedAt,
    })
    .from(GamePlayTable)
    .innerJoin(GameInfoTable, eq(GameInfoTable.id, GamePlayTable.gameId))
    .where(
      nsfwFilter
        ? and(ne(GamePlayTable.lastLaunchedAt, ''), nsfwFilter)
        : ne(GamePlayTable.lastLaunchedAt, ''),
    )
    .orderBy(desc(GamePlayTable.lastLaunchedAt))
    .limit(RECENT_LIMIT)

  let recentVisits: Array<{
    id: number
    gameId: number
    type: string
    title: string
    href: string
  }> = []

  try {
    const visitRows = await db
      .select({
        id: RecentVisitTable.id,
        gameId: RecentVisitTable.gameId,
        type: RecentVisitTable.type,
        href: RecentVisitTable.href,
        name: GameInfoTable.name,
        nameCn: GameInfoTable.nameCn,
        nsfw: GameInfoTable.nsfw,
      })
      .from(RecentVisitTable)
      .innerJoin(GameInfoTable, eq(GameInfoTable.id, RecentVisitTable.gameId))
      .orderBy(desc(RecentVisitTable.visitedAt))
      .limit(RECENT_LIMIT * 2)

    recentVisits = visitRows
      .filter((row) => includeNsfw || row.nsfw !== 1)
      .slice(0, RECENT_LIMIT)
      .map((row) => ({
        id: row.id,
        gameId: row.gameId,
        type: row.type,
        title: getGameDisplayTitle(row.nameCn, row.name),
        href: row.href,
      }))
  } catch {
    recentVisits = []
  }

  return {
    recentGames: recentGameRows.map((row) => ({
      id: row.id,
      title: getGameDisplayTitle(row.nameCn, row.name),
      developer: row.developer || '',
      hasExe: Boolean(row.exePath?.trim()),
      href: `/game/info/${row.id}`,
    })),
    recentVisits,
  }
}

export async function GET(req: NextRequest) {
  try {
    const includeNsfw =
      (req.nextUrl.searchParams.get('includeNsfw') || 'true').trim().toLowerCase() !== 'false'
    const mode = (req.nextUrl.searchParams.get('mode') || '').trim().toLowerCase()

    if (mode === 'random') {
      return await handleRandomGame(includeNsfw)
    }

    const rawQuery = (req.nextUrl.searchParams.get('q') || '').trim().slice(0, MAX_QUERY_LENGTH)

    if (!rawQuery) {
      const overview = await getRecentOverview(includeNsfw)
      return NextResponse.json({
        data: {
          query: '',
          ...overview,
          games: [],
          characters: [],
          memories: [],
          guides: [],
          osts: [],
          quotes: [],
        },
      })
    }

    const pattern = `%${escapeLikePattern(rawQuery.toLowerCase())}%`
    const nsfwFilter = includeNsfw ? undefined : ne(GameInfoTable.nsfw, 1)

    const likeLower = (column: unknown) =>
      sql`LOWER(COALESCE(${column}, '')) LIKE ${pattern} ESCAPE '\\'`

    const [gameRows, characterRows, memoryRows, guideRows, ostRows, quoteRows] = await Promise.all([
      db
        .select({
          id: GameInfoTable.id,
          name: GameInfoTable.name,
          nameCn: GameInfoTable.nameCn,
          developer: GameInfoTable.developer,
          exePath: GamePlayTable.exePath,
        })
        .from(GameInfoTable)
        .leftJoin(GamePlayTable, eq(GamePlayTable.gameId, GameInfoTable.id))
        .where(
          and(
            or(
              likeLower(GameInfoTable.nameCn),
              likeLower(GameInfoTable.name),
              likeLower(GameInfoTable.ailases),
              likeLower(GameInfoTable.developer),
            ),
            nsfwFilter,
          ),
        )
        .limit(GROUP_LIMIT),

      db
        .select({
          id: CharacterTable.id,
          gameId: CharacterTable.gameId,
          vndbId: CharacterTable.vndbId,
          name: CharacterTable.name,
          original: CharacterTable.original,
          gameName: GameInfoTable.name,
          gameNameCn: GameInfoTable.nameCn,
        })
        .from(CharacterTable)
        .innerJoin(GameInfoTable, eq(GameInfoTable.id, CharacterTable.gameId))
        .where(
          and(or(likeLower(CharacterTable.name), likeLower(CharacterTable.original)), nsfwFilter),
        )
        .limit(GROUP_LIMIT),

      db
        .select({
          id: GameMemoryTable.id,
          gameId: GameMemoryTable.gameId,
          title: GameMemoryTable.title,
          description: GameMemoryTable.description,
          gameName: GameInfoTable.name,
          gameNameCn: GameInfoTable.nameCn,
        })
        .from(GameMemoryTable)
        .innerJoin(GameInfoTable, eq(GameInfoTable.id, GameMemoryTable.gameId))
        .where(
          and(
            or(likeLower(GameMemoryTable.title), likeLower(GameMemoryTable.description)),
            nsfwFilter,
          ),
        )
        .orderBy(desc(GameMemoryTable.updatedAt))
        .limit(GROUP_LIMIT),

      db
        .select({
          id: GameGuideTable.id,
          gameId: GameGuideTable.gameId,
          name: GameGuideTable.name,
          gameName: GameInfoTable.name,
          gameNameCn: GameInfoTable.nameCn,
        })
        .from(GameGuideTable)
        .innerJoin(GameInfoTable, eq(GameInfoTable.id, GameGuideTable.gameId))
        .where(
          and(
            or(
              likeLower(GameGuideTable.name),
              likeLower(GameInfoTable.nameCn),
              likeLower(GameInfoTable.name),
            ),
            nsfwFilter,
          ),
        )
        .limit(GROUP_LIMIT),

      db
        .select({
          id: GameOstTable.id,
          gameId: GameOstTable.gameId,
          name: GameOstTable.name,
          gameName: GameInfoTable.name,
          gameNameCn: GameInfoTable.nameCn,
        })
        .from(GameOstTable)
        .leftJoin(GameInfoTable, eq(GameInfoTable.id, GameOstTable.gameId))
        .where(
          and(
            or(
              likeLower(GameOstTable.name),
              likeLower(GameInfoTable.nameCn),
              likeLower(GameInfoTable.name),
            ),
            nsfwFilter ? or(nsfwFilter, isNull(GameInfoTable.id)) : undefined,
          ),
        )
        .limit(GROUP_LIMIT),

      db
        .select({
          id: GameQuoteTable.id,
          gameId: GameQuoteTable.gameId,
          content: GameQuoteTable.content,
          gameName: GameInfoTable.name,
          gameNameCn: GameInfoTable.nameCn,
        })
        .from(GameQuoteTable)
        .innerJoin(GameInfoTable, eq(GameInfoTable.id, GameQuoteTable.gameId))
        .where(
          and(or(likeLower(GameQuoteTable.content), likeLower(GameQuoteTable.context)), nsfwFilter),
        )
        .orderBy(desc(GameQuoteTable.id))
        .limit(GROUP_LIMIT),
    ])

    return NextResponse.json({
      data: {
        query: rawQuery,
        recentGames: [],
        recentVisits: [],
        games: gameRows.map((row) => ({
          id: row.id,
          title: getGameDisplayTitle(row.nameCn, row.name),
          developer: row.developer || '',
          hasExe: Boolean(row.exePath?.trim()),
          href: `/game/info/${row.id}`,
        })),
        characters: characterRows.map((row) => ({
          id: row.id,
          gameId: row.gameId,
          name: row.name || row.original || row.vndbId,
          gameTitle: getGameDisplayTitle(row.gameNameCn, row.gameName),
          href: row.vndbId
            ? `/game/character/${encodeURIComponent(row.vndbId)}?gameId=${row.gameId}`
            : `/character/${row.gameId}`,
        })),
        memories: memoryRows.map((row) => ({
          id: row.id,
          gameId: row.gameId,
          title: row.title?.trim() || truncateText(row.description || '未命名回忆', 32),
          gameTitle: getGameDisplayTitle(row.gameNameCn, row.gameName),
          href: `/game/info/${row.gameId}/memory/${row.id}`,
        })),
        guides: guideRows.map((row) => ({
          id: row.id,
          gameId: row.gameId,
          name: row.name || getGameDisplayTitle(row.gameNameCn, row.gameName),
          gameTitle: getGameDisplayTitle(row.gameNameCn, row.gameName),
          href: `/guide/${row.gameId}`,
        })),
        osts: ostRows.map((row) => ({
          id: row.id,
          gameId: row.gameId,
          name: row.name,
          gameTitle: row.gameName
            ? getGameDisplayTitle(row.gameNameCn, row.gameName)
            : '自定义 OST',
          href: `/ost/${row.id}`,
        })),
        quotes: quoteRows.map((row) => ({
          id: row.id,
          gameId: row.gameId,
          content: truncateText(row.content),
          gameTitle: getGameDisplayTitle(row.gameNameCn, row.gameName),
          href: '/quote',
        })),
      },
    })
  } catch (error) {
    console.error('Command palette search failed:', error)
    return NextResponse.json({ error: '全局搜索失败' }, { status: 500 })
  }
}
