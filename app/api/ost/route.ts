import { and, desc, eq, like, or, sql } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import fs from 'node:fs'
import path from 'node:path'

import { GameInfoTable, GameOstTable, GameOstSongsTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { normalizeOstSourceRef } from '@/lib/ost-source-ref'
import { api } from '@/lib/request-utils'
import { findOstDuplicate } from '@/lib/server/ost-duplicate'
import { ensureOstSchema } from '@/lib/server/ost-schema'
import { cleanupUnusedOstAssets } from '@/lib/server/ost-storage'
import { getAssetsDir, getLegacyPublicAssetsDir } from '@/lib/server/runtime-paths.mjs'

import type { OstCreateAlbum } from '@/types/ost'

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

const getOstList = async (req: NextRequest) => {
  try {
    await ensureOstSchema()
    const keyword = normalizeText(req.nextUrl.searchParams.get('keyword'))
    const gameId = parsePositiveNumber(req.nextUrl.searchParams.get('gameId'))
    const page = parsePositiveNumber(req.nextUrl.searchParams.get('page'))
    const pageSize = parsePositiveNumber(req.nextUrl.searchParams.get('pageSize'))

    const conditions = []

    if (gameId) {
      conditions.push(eq(GameOstTable.gameId, gameId))
    }

    if (keyword) {
      const keywordPattern = `%${keyword}%`
      conditions.push(
        or(
          like(GameOstTable.name, keywordPattern),
          like(GameOstTable.cover, keywordPattern),
          like(GameInfoTable.name, keywordPattern),
          like(GameInfoTable.nameCn, keywordPattern),
        ),
      )
    }

    const rows = await db
      .select({
        id: GameOstTable.id,
        gameId: GameOstTable.gameId,
        name: GameOstTable.name,
        cover: GameOstTable.cover,
        resource: GameOstTable.resource,
        createdAt: GameOstTable.createdAt,
        updatedAt: GameOstTable.updatedAt,
        gameName: GameInfoTable.name,
        gameNameCn: GameInfoTable.nameCn,
        gameCover: GameInfoTable.cover,
        gameBg: GameInfoTable.bg,
      })
      .from(GameOstTable)
      .leftJoin(GameInfoTable, eq(GameOstTable.gameId, GameInfoTable.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(GameOstTable.id))

    const sourceRows = await db.all<{ id: number; sourceRef?: string | null }>(
      sql`SELECT id, sourceRef FROM game_ost`,
    )
    const sourceRefById = new Map(sourceRows.map((row) => [row.id, row.sourceRef ?? '']))

    const items = rows.map((row) => ({
      ...row,
      resource: row.resource ?? '',
      sourceRef: sourceRefById.get(row.id) ?? '',
      gameName: row.gameName ?? '',
      gameNameCn: row.gameNameCn ?? '',
      gameCover: row.gameCover ?? '',
      gameBg: row.gameBg ?? '',
    }))

    if (page && pageSize) {
      const size = Math.min(pageSize, 100)
      const start = (page - 1) * size
      return NextResponse.json({
        data: {
          items: items.slice(start, start + size),
          total: items.length,
          page,
          pageSize: size,
          hasMore: start + size < items.length,
        },
      })
    }

    return NextResponse.json({
      data: {
        items,
      },
    })
  } catch (error) {
    console.error('Get ost list failed:', error)
    return NextResponse.json({ error: 'Failed to get ost list' }, { status: 500 })
  }
}

// 根据URL获取文件后缀
const getExtensionFromUrl = (url: string): string => {
  try {
    const urlObj = new URL(url)
    const pathname = urlObj.pathname
    const lastDot = pathname.lastIndexOf('.')
    if (lastDot > 0 && lastDot < pathname.length - 1) {
      return pathname.slice(lastDot + 1).toLowerCase()
    }
  } catch {
    // ignore
  }
  return 'png' // 默认 png
}

// 下载封面到本地并返回本地路径
const downloadCoverToLocal = async (
  coverUrl: string,
  ostId: number,
  ostName: string,
): Promise<string | null> => {
  try {
    const assetsDir = path.join(getAssetsDir(), 'ost')
    const ostDir = path.join(assetsDir, String(ostId))

    if (!fs.existsSync(ostDir)) {
      fs.mkdirSync(ostDir, { recursive: true })
    }

    // 生成文件名，根据URL获取后缀
    const extension = getExtensionFromUrl(coverUrl)
    const sanitizedName = ostName.replace(/[/\\?%*:|"<>]/g, '-')
    const fileName = `${sanitizedName}.${extension}`
    const localPath = `/assets/ost/${ostId}/${fileName}`
    const fullPath = path.join(ostDir, fileName)

    // 下载图片
    const response = await api.get(coverUrl, {
      adapter: 'fetch',
      responseType: 'arraybuffer',
    })

    const buffer = Buffer.from(response.data)

    // 保存到本地
    fs.writeFileSync(fullPath, buffer)

    return localPath
  } catch (error) {
    console.error('Download cover failed:', error)
    return null
  }
}

const createOst = async (req: NextRequest) => {
  try {
    await ensureOstSchema()
    const payload = (await req.json().catch(() => null)) as
      | (Partial<OstCreateAlbum> & { gameId?: number })
      | { gameId?: number; albums: OstCreateAlbum[] }
      | null

    const rawGameId = payload?.gameId
    const gameId = rawGameId === undefined || rawGameId === null ? 0 : Number(rawGameId)
    if (!payload || !Number.isInteger(gameId) || gameId < 0) {
      return NextResponse.json({ error: '无效的游戏 id' }, { status: 400 })
    }

    const isBatch = 'albums' in payload
    const albums = isBatch ? payload.albums : [payload]
    if (
      !Array.isArray(albums) ||
      !albums.length ||
      albums.some((album) => !normalizeText(album?.name) || !normalizeText(album?.cover))
    ) {
      return NextResponse.json({ error: 'OST 名称和封面不能为空' }, { status: 400 })
    }

    if (gameId > 0) {
      const game = await db
        .select({ id: GameInfoTable.id })
        .from(GameInfoTable)
        .where(eq(GameInfoTable.id, gameId))
        .limit(1)

      if (!game[0]) {
        return NextResponse.json({ error: '游戏不存在' }, { status: 404 })
      }
    }

    const duplicateError = await findOstDuplicate(
      albums.map((album) => ({
        name: normalizeText(album.name),
        sourceRef: album.sourceRef,
        songs: album.songs,
      })),
    )
    if (duplicateError) {
      return NextResponse.json({ error: duplicateError }, { status: 409 })
    }

    const now = new Date().toISOString()
    const items = await db.transaction(async (tx) => {
      const created = []
      for (const album of albums) {
        const albumName = normalizeText(album.name)
        const albumCover = normalizeText(album.cover)
        const albumResource = normalizeText(album.resource || 'khinsider')
        const sourceRef = normalizeOstSourceRef(album.sourceRef)
        await tx.run(
          sql`INSERT INTO game_ost (gameId, name, cover, resource, sourceRef, createdAt, updatedAt)
              VALUES (${gameId}, ${albumName}, ${albumCover}, ${albumResource}, ${sourceRef}, ${now}, ${now})`,
        )
        const inserted = await tx.all<{ id: number }>(sql`SELECT last_insert_rowid() AS id`)
        const id = Number(inserted[0]?.id)
        if (!Number.isInteger(id) || id <= 0) throw new Error('无法读取新建专辑 ID')
        const item = {
          id,
          gameId,
          name: albumName,
          cover: albumCover,
          resource: albumResource,
          createdAt: now,
          updatedAt: now,
        }

        const validSongs = (album.songs ?? [])
          .map((song) => ({
            gameId,
            ostId: item.id,
            name: normalizeText(song.name),
            url: normalizeText(song.url),
            mediaType: normalizeText(song.mediaType),
            lyricsText: normalizeText(song.lyricsText),
            lyricsPath: normalizeText(song.lyricsPath),
            createdAt: now,
            updatedAt: now,
          }))
          .filter((song) => Boolean(song.name && song.url))

        if (validSongs.length > 0) {
          await tx.insert(GameOstSongsTable).values(validSongs)
        }
        created.push({ ...item, sourceRef })
      }
      return created
    })

    return NextResponse.json({ data: isBatch ? { items } : { item: items[0] } })
  } catch (error) {
    console.error('Create ost failed:', error)
    return NextResponse.json({ error: 'Failed to create ost' }, { status: 500 })
  }
}

const deleteOst = async (req: NextRequest) => {
  try {
    // 支持查询参数和路径参数两种方式
    const ostId =
      parsePositiveNumber(req.nextUrl.searchParams.get('id')) ||
      parsePositiveNumber(req.nextUrl.searchParams.get('ostId'))

    if (!ostId) {
      return NextResponse.json({ error: 'Missing or invalid id parameter' }, { status: 400 })
    }

    // 检查 OST 是否存在
    const existing = await db
      .select({ id: GameOstTable.id, cover: GameOstTable.cover })
      .from(GameOstTable)
      .where(eq(GameOstTable.id, ostId))
      .limit(1)

    if (!existing[0]) {
      return NextResponse.json({ error: 'OST 不存在' }, { status: 404 })
    }

    const songs = await db
      .select({ url: GameOstSongsTable.url })
      .from(GameOstSongsTable)
      .where(eq(GameOstSongsTable.ostId, ostId))

    // 删除关联的歌曲记录
    await db.delete(GameOstSongsTable).where(eq(GameOstSongsTable.ostId, ostId))

    // 删除 OST 记录
    await db.delete(GameOstTable).where(eq(GameOstTable.id, ostId))

    await cleanupUnusedOstAssets([existing[0].cover, ...songs.map((song) => song.url)])

    return NextResponse.json({ data: { success: true } })
  } catch (error) {
    console.error('Delete ost failed:', error)
    return NextResponse.json({ error: 'Failed to delete ost' }, { status: 500 })
  }
}

// 后台检查并下载所有OST封面到本地
const syncCoverToLocal = async () => {
  try {
    // 获取所有OST
    const allOst = await db
      .select({
        id: GameOstTable.id,
        name: GameOstTable.name,
        cover: GameOstTable.cover,
      })
      .from(GameOstTable)

    for (const ost of allOst) {
      // 检查是否是网络链接（本地链接不需要处理）
      if (!ost.cover || !ost.cover.startsWith('http')) {
        continue
      }

      // 检查本地文件是否已存在
      const extension = getExtensionFromUrl(ost.cover)
      const sanitizedName = ost.name.replace(/[/\\?%*:|"<>]/g, '-')
      const fileName = `${sanitizedName}.${extension}`
      const localPath = `/assets/ost/${ost.id}/${fileName}`
      const fullPath = path.join(getAssetsDir(), 'ost', String(ost.id), fileName)
      const legacyPath = path.join(getLegacyPublicAssetsDir(), 'ost', String(ost.id), fileName)

      if (fs.existsSync(fullPath) || fs.existsSync(legacyPath)) {
        // 文件已存在，更新数据库路径
        const now = new Date().toISOString()
        await db
          .update(GameOstTable)
          .set({ cover: localPath, updatedAt: now })
          .where(eq(GameOstTable.id, ost.id))
      } else {
        // 文件不存在，下载并保存
        const downloadedPath = await downloadCoverToLocal(ost.cover, ost.id, ost.name)
        if (downloadedPath) {
          const now = new Date().toISOString()
          await db
            .update(GameOstTable)
            .set({ cover: downloadedPath, updatedAt: now })
            .where(eq(GameOstTable.id, ost.id))
        }
      }
    }

    return NextResponse.json({ data: { synced: true } })
  } catch (error) {
    console.error('Sync cover failed:', error)
    return NextResponse.json({ error: 'Failed to sync covers' }, { status: 500 })
  }
}

export { getOstList as GET, createOst as POST, deleteOst as DELETE, syncCoverToLocal as PATCH }
