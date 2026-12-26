import { desc, eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import {
  DEFAULT_GAME_LIBRARY_PAGE_SIZE,
  normalizeGameLibrarySortField,
  normalizeGameLibrarySortOrder,
} from '@/lib/game-library-grouping'
import { getServerGameCardList, getServerGameCardPage } from '@/lib/server/game-card-list'
import { resolveLayoutLibraryGroup } from '@/lib/settings/layout-settings'

const parsePositiveInt = (raw: string | null, fallback: number) => {
  if (!raw) return fallback
  const num = Number(raw)
  return Number.isFinite(num) && num >= 1 ? Math.trunc(num) : fallback
}

const getGameCardList = async (req: NextRequest) => {
  try {
    const params = req.nextUrl.searchParams
    const includeNsfw = (params.get('includeNsfw') || 'true').trim().toLowerCase() !== 'false'

    if (params.get('view') === 'options') {
      const options = await db
        .select({
          id: GameInfoTable.id,
          name: GameInfoTable.name,
          nameCn: GameInfoTable.nameCn,
          cover: GameInfoTable.cover,
        })
        .from(GameInfoTable)
        .where(includeNsfw ? undefined : eq(GameInfoTable.nsfw, 0))
        .orderBy(desc(GameInfoTable.id))
      return NextResponse.json({
        data: options.map((row) => ({
          id: String(row.id),
          title: row.nameCn || row.name,
          cover: row.cover?.trim() || '',
        })),
      })
    }

    if (params.has('page') || params.has('pageSize')) {
      const hasFolderKey = params.has('folderKey')
      const groupParam = params.get('groupBy')
      const data = await getServerGameCardPage({
        includeNsfw,
        page: parsePositiveInt(params.get('page'), 1),
        pageSize: parsePositiveInt(params.get('pageSize'), DEFAULT_GAME_LIBRARY_PAGE_SIZE),
        keyword: params.get('keyword') || undefined,
        groupBy: groupParam ? resolveLayoutLibraryGroup(groupParam) : undefined,
        folderKey: hasFolderKey ? (params.get('folderKey') ?? '') : undefined,
        status: params.get('status') || undefined,
        developer: params.get('developer') || undefined,
        sort: normalizeGameLibrarySortField(params.get('sort')),
        order: normalizeGameLibrarySortOrder(params.get('order')),
      })
      return NextResponse.json({ data })
    }

    const data = await getServerGameCardList(includeNsfw)
    return NextResponse.json({ data })
  } catch (error) {
    console.error('Get game card list failed:', error)
    return NextResponse.json({ error: 'Failed to get game card list' }, { status: 500 })
  }
}

export { getGameCardList as GET }
