import { sql } from 'drizzle-orm'

import { GameOstSongsTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { collectNeteaseSongIds, normalizeOstSourceRef, sameSongIdSet } from '@/lib/ost-source-ref'

export type OstDuplicateCandidate = {
  name: string
  sourceRef?: string
  songs?: Array<{ url?: string; lyricsPath?: string; neteaseId?: number }>
}

export async function findOstDuplicate(albums: OstDuplicateCandidate[]) {
  const existing = await db.all<{ id: number; name: string; sourceRef?: string | null }>(
    sql`SELECT id, name, sourceRef FROM game_ost`,
  )

  const songs = await db
    .select({
      ostId: GameOstSongsTable.ostId,
      url: GameOstSongsTable.url,
      lyricsPath: GameOstSongsTable.lyricsPath,
    })
    .from(GameOstSongsTable)

  const songsByOst = new Map<number, Array<{ url: string; lyricsPath: string }>>()
  for (const song of songs) {
    const list = songsByOst.get(song.ostId) ?? []
    list.push({ url: song.url, lyricsPath: song.lyricsPath ?? '' })
    songsByOst.set(song.ostId, list)
  }

  const existingRefs = new Map<string, string>()
  const existingSongSets = existing.map((item) => {
    const sourceRef = normalizeOstSourceRef(item.sourceRef)
    if (sourceRef) existingRefs.set(sourceRef, item.name)
    return {
      name: item.name,
      sourceRef,
      songIds: collectNeteaseSongIds(songsByOst.get(item.id)),
    }
  })

  const seenRefs = new Set<string>()
  for (const album of albums) {
    const sourceRef = normalizeOstSourceRef(album.sourceRef)
    const songIds = collectNeteaseSongIds(album.songs)
    const label = album.name.trim() || sourceRef || '未命名专辑'

    if (sourceRef && seenRefs.has(sourceRef)) {
      return `「${label}」在本次导入中重复`
    }
    if (sourceRef) seenRefs.add(sourceRef)

    const existingName = sourceRef ? existingRefs.get(sourceRef) : undefined
    if (existingName) {
      return `「${label}」已导入，不能重复添加同一网易云 ID`
    }

    if (!songIds.length) continue
    const matched = existingSongSets.find((item) => sameSongIdSet(item.songIds, songIds))
    if (matched) {
      return `「${label}」与已有专辑「${matched.name}」曲目相同，不能重复导入`
    }
  }

  return ''
}
