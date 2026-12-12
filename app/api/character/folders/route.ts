import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { CharacterTable, GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { folderPage, pageSlice } from '@/lib/server/folder-page'

import type {
  CharacterFoldersSort,
  CharacterGameFolder,
  CharacterPreviewItem,
} from '@/types/character'

const parseSort = (value: string | null): CharacterFoldersSort => {
  if (value === 'name_asc' || value === 'recent') {
    return value
  }
  return 'count_desc'
}

const pickPreviewCharacters = (
  items: CharacterPreviewItem[],
  limit = 3,
): CharacterPreviewItem[] => {
  const withImage: CharacterPreviewItem[] = []
  const withoutImage: CharacterPreviewItem[] = []

  for (const item of items) {
    if (item.imageUrl.trim()) {
      withImage.push(item)
    } else {
      withoutImage.push(item)
    }
  }

  return [...withImage, ...withoutImage].slice(0, limit)
}

export async function GET(req: NextRequest) {
  try {
    const includeNsfw =
      (req.nextUrl.searchParams.get('includeNsfw') || 'true').trim().toLowerCase() !== 'false'
    const keyword = (req.nextUrl.searchParams.get('keyword') || '').trim().toLowerCase()
    const sort = parseSort(req.nextUrl.searchParams.get('sort'))

    const gameQuery = db
      .select({
        id: GameInfoTable.id,
        name: GameInfoTable.name,
        nameCn: GameInfoTable.nameCn,
        cover: GameInfoTable.cover,
        bg: GameInfoTable.bg,
        nsfw: GameInfoTable.nsfw,
      })
      .from(GameInfoTable)

    const games = includeNsfw ? await gameQuery : await gameQuery.where(eq(GameInfoTable.nsfw, 0))
    if (!keyword && req.nextUrl.searchParams.has('pageSize'))
      return NextResponse.json({
        data: await folderPage('character', games, sort, req.nextUrl.searchParams),
      })

    const characters = await db
      .select({
        id: CharacterTable.id,
        gameId: CharacterTable.gameId,
        vndbId: CharacterTable.vndbId,
        name: CharacterTable.name,
        original: CharacterTable.original,
        imageUrl: CharacterTable.imageUrl,
      })
      .from(CharacterTable)
      .orderBy(CharacterTable.id)

    const charsByGameId = new Map<number, CharacterPreviewItem[]>()
    for (const row of characters) {
      const list = charsByGameId.get(row.gameId) ?? []
      list.push({
        id: row.id,
        vndbId: row.vndbId,
        name: row.name,
        original: row.original ?? '',
        imageUrl: row.imageUrl ?? '',
      })
      charsByGameId.set(row.gameId, list)
    }

    let gamesWithCharacters = 0
    let totalCharacters = 0
    const folderItems: CharacterGameFolder[] = []

    for (const game of games) {
      const gameChars = charsByGameId.get(game.id) ?? []
      if (gameChars.length > 0) {
        gamesWithCharacters += 1
        totalCharacters += gameChars.length
      }

      if (gameChars.length === 0) {
        continue
      }

      const gameMatches =
        !keyword ||
        game.name.toLowerCase().includes(keyword) ||
        game.nameCn.toLowerCase().includes(keyword)

      const matchedChars = keyword
        ? gameChars.filter(
            (char) =>
              char.name.toLowerCase().includes(keyword) ||
              char.original.toLowerCase().includes(keyword),
          )
        : []

      if (keyword && !gameMatches && matchedChars.length === 0) {
        continue
      }

      const previewSource = matchedChars.length > 0 ? matchedChars : gameChars

      folderItems.push({
        gameId: game.id,
        gameName: game.name,
        gameNameCn: game.nameCn,
        gameCover: game.cover ?? '',
        gameBg: game.bg ?? '',
        nsfw: Boolean(game.nsfw),
        characterCount: gameChars.length,
        matchedCount: keyword ? matchedChars.length : gameChars.length,
        previewCharacters: pickPreviewCharacters(previewSource, 3),
      })
    }

    folderItems.sort((a, b) => {
      if (sort === 'name_asc') {
        const titleA = a.gameNameCn || a.gameName
        const titleB = b.gameNameCn || b.gameName
        return titleA.localeCompare(titleB, 'zh-CN') || b.gameId - a.gameId
      }
      if (sort === 'recent') {
        return b.gameId - a.gameId
      }
      return b.characterCount - a.characterCount || b.gameId - a.gameId
    })

    return NextResponse.json({
      data: {
        total: folderItems.length,
        items: pageSlice(folderItems, req.nextUrl.searchParams),
        summary: {
          totalGames: games.length,
          gamesWithCharacters,
          totalCharacters,
        },
      },
    })
  } catch (error) {
    console.error('Fetch character folders failed:', error)
    return NextResponse.json({ error: '获取角色文件夹列表失败' }, { status: 500 })
  }
}
