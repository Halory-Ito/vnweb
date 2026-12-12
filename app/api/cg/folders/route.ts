import { asc, desc, eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { CGTable, GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getCgCategoryLabelServer } from '@/lib/server/cg-storage'
import { folderPage, pageSlice } from '@/lib/server/folder-page'

import type { CgFoldersSort, CgGameFolder, CgPreviewItem } from '@/types/cg'

const parseSort = (value: string | null): CgFoldersSort => {
  if (value === 'name_asc' || value === 'recent') {
    return value
  }
  return 'count_desc'
}

type FolderCgSummary = {
  preview: CgPreviewItem
  categoryLabel: string
  source: string
  description: string
  fileSize: number
  updatedAt: string
  id: number
}

const pickPreviewCgs = (items: FolderCgSummary[], limit = 3): CgPreviewItem[] => {
  const valid: CgPreviewItem[] = []
  for (const item of items) {
    if ((item.preview.thumbnail || item.preview.url).trim()) {
      valid.push(item.preview)
    }
    if (valid.length >= limit) {
      break
    }
  }
  return valid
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
        data: await folderPage('cg', games, sort, req.nextUrl.searchParams),
      })

    const cgRows = await db
      .select({
        id: CGTable.id,
        gameId: CGTable.gameId,
        name: CGTable.name,
        url: CGTable.url,
        thumbnail: CGTable.thumbnail,
        category: CGTable.category,
        description: CGTable.description,
        source: CGTable.source,
        fileSize: CGTable.fileSize,
        sortOrder: CGTable.sortOrder,
        createdAt: CGTable.createdAt,
        updatedAt: CGTable.updatedAt,
      })
      .from(CGTable)
      .orderBy(asc(CGTable.sortOrder), desc(CGTable.id))

    const cgsByGameId = new Map<number, FolderCgSummary[]>()
    for (const row of cgRows) {
      const category = (row.category ?? '').trim()
      const list = cgsByGameId.get(row.gameId) ?? []
      list.push({
        id: row.id,
        preview: {
          id: row.id,
          name: row.name ?? '',
          url: row.url,
          thumbnail: row.thumbnail ?? '',
          category,
        },
        categoryLabel: getCgCategoryLabelServer(category),
        source: row.source ?? '',
        description: row.description ?? '',
        fileSize: row.fileSize ?? 0,
        updatedAt: row.updatedAt || row.createdAt || '',
      })
      cgsByGameId.set(row.gameId, list)
    }

    let gamesWithCgs = 0
    let totalCgs = 0
    const folderItems: Array<CgGameFolder & { maxCgId: number }> = []

    for (const game of games) {
      const gameCgs = cgsByGameId.get(game.id) ?? []
      if (gameCgs.length === 0) {
        continue
      }

      gamesWithCgs += 1
      totalCgs += gameCgs.length

      const gameMatches =
        !keyword ||
        game.name.toLowerCase().includes(keyword) ||
        game.nameCn.toLowerCase().includes(keyword)

      const matchedCgs = keyword
        ? gameCgs.filter(
            (item) =>
              item.preview.name.toLowerCase().includes(keyword) ||
              item.preview.category.toLowerCase().includes(keyword) ||
              item.categoryLabel.toLowerCase().includes(keyword) ||
              item.source.toLowerCase().includes(keyword) ||
              item.description.toLowerCase().includes(keyword),
          )
        : []

      if (keyword && !gameMatches && matchedCgs.length === 0) {
        continue
      }

      let totalFileSize = 0
      let latestUpdatedAt = ''
      let maxCgId = 0
      for (const item of gameCgs) {
        totalFileSize += item.fileSize
        if (item.updatedAt && item.updatedAt > latestUpdatedAt) {
          latestUpdatedAt = item.updatedAt
        }
        if (item.id > maxCgId) {
          maxCgId = item.id
        }
      }

      const previewSource = matchedCgs.length > 0 ? matchedCgs : gameCgs

      folderItems.push({
        gameId: game.id,
        gameName: game.name,
        gameNameCn: game.nameCn,
        gameCover: game.cover ?? '',
        gameBg: game.bg ?? '',
        nsfw: Boolean(game.nsfw),
        cgCount: gameCgs.length,
        totalFileSize,
        matchedCount: keyword ? matchedCgs.length : gameCgs.length,
        latestUpdatedAt,
        previewCgs: pickPreviewCgs(previewSource, 3),
        maxCgId,
      })
    }

    folderItems.sort((a, b) => {
      if (sort === 'name_asc') {
        const titleA = a.gameNameCn || a.gameName
        const titleB = b.gameNameCn || b.gameName
        return titleA.localeCompare(titleB, 'zh-CN') || b.gameId - a.gameId
      }
      if (sort === 'recent') {
        return (
          b.latestUpdatedAt.localeCompare(a.latestUpdatedAt) ||
          b.maxCgId - a.maxCgId ||
          b.gameId - a.gameId
        )
      }
      return b.cgCount - a.cgCount || b.maxCgId - a.maxCgId || b.gameId - a.gameId
    })

    const items: CgGameFolder[] = folderItems.map(({ maxCgId: _maxCgId, ...rest }) => rest)

    return NextResponse.json({
      data: {
        total: items.length,
        items: pageSlice(items, req.nextUrl.searchParams),
        summary: {
          totalGames: games.length,
          gamesWithCgs,
          totalCgs,
        },
      },
    })
  } catch (error) {
    console.error('Fetch CG folders failed:', error)
    return NextResponse.json({ error: '获取 CG 文件夹列表失败' }, { status: 500 })
  }
}
