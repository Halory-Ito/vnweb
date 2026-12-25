import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { GameOstSongsTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import {
  buildOstSongDownloadResponse,
  getOstSongDownloadMeta,
} from '@/lib/server/ost-song-download'
import { isEnhancedQuality } from '@/lib/settings/enhanced-quality'
import { isMetingDownloadBitrate } from '@/lib/settings/meting-settings'

const querySchema = z.object({
  id: z.coerce.number().int().positive(),
  meta: z.enum(['1']).optional(),
  quality: z.string().trim().optional(),
  bitrate: z.coerce.number().int().optional(),
  filename: z.string().trim().max(120).optional(),
})

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const parsed = querySchema.safeParse({
    id: searchParams.get('id') ?? '',
    meta: searchParams.get('meta') || undefined,
    quality: searchParams.get('quality') || undefined,
    bitrate: searchParams.get('bitrate') || undefined,
    filename: searchParams.get('filename') || undefined,
  })
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || '无效的下载参数' },
      { status: 400 },
    )
  }

  const { id, meta, quality, bitrate, filename } = parsed.data
  if (quality && quality !== 'original' && !isEnhancedQuality(quality)) {
    return NextResponse.json({ error: '请选择有效的音质' }, { status: 400 })
  }
  if (bitrate !== undefined && !isMetingDownloadBitrate(bitrate)) {
    return NextResponse.json({ error: '请选择有效的码率' }, { status: 400 })
  }

  const [song] = await db
    .select({
      id: GameOstSongsTable.id,
      gameId: GameOstSongsTable.gameId,
      ostId: GameOstSongsTable.ostId,
      name: GameOstSongsTable.name,
      url: GameOstSongsTable.url,
      mediaType: GameOstSongsTable.mediaType,
      lyricsText: GameOstSongsTable.lyricsText,
      lyricsPath: GameOstSongsTable.lyricsPath,
    })
    .from(GameOstSongsTable)
    .where(eq(GameOstSongsTable.id, id))
    .limit(1)

  if (!song) {
    return NextResponse.json({ error: '歌曲不存在' }, { status: 404 })
  }

  try {
    if (meta === '1') {
      return NextResponse.json(
        { data: await getOstSongDownloadMeta(song) },
        { headers: { 'Cache-Control': 'no-store' } },
      )
    }

    return await buildOstSongDownloadResponse({
      song: {
        id: song.id,
        gameId: song.gameId,
        ostId: song.ostId,
        name: song.name,
        url: song.url,
        mediaType: song.mediaType ?? '',
        lyricsText: song.lyricsText ?? '',
        lyricsPath: song.lyricsPath ?? '',
      },
      filename,
      quality,
      bitrate,
    })
  } catch (error) {
    console.error('Download OST song failed:', error)
    return NextResponse.json({ error: '下载歌曲失败' }, { status: 500 })
  }
}
