import { desc, eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getServerGameCardList } from '@/lib/server/game-card-list'

const getGameCardList = async (req: NextRequest) => {
  try {
    const includeNsfw =
      (req.nextUrl.searchParams.get('includeNsfw') || 'true').trim().toLowerCase() !== 'false'

    if (req.nextUrl.searchParams.get('view') === 'options') {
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

    const data = await getServerGameCardList(includeNsfw)
    return NextResponse.json({ data })
  } catch (error) {
    console.error('Get game card list failed:', error)
    return NextResponse.json({ error: 'Failed to get game card list' }, { status: 500 })
  }
}

export { getGameCardList as GET }
