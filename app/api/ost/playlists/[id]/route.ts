import { NextRequest, NextResponse } from 'next/server'

import { NeteasePlaylistError } from '@/lib/server/netease-playlists'
import { getOstPlaylist } from '@/lib/server/ost-playlists'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isPlatformEnabledOnServer('enhanced', 'music-service')))
    return Response.json({ error: '该音乐服务未启用' }, { status: 403 })
  const { id } = await params
  if (!/^\d{1,16}$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) <= 0)
    return NextResponse.json({ error: '无效的歌单 ID' }, { status: 400 })

  const prefer = request.nextUrl.searchParams.get('service') === 'meting' ? 'meting' : 'enhanced'
  try {
    return NextResponse.json({ data: await getOstPlaylist(id, prefer) })
  } catch (error) {
    if (error instanceof NeteasePlaylistError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    return NextResponse.json(
      { error: '无法读取完整歌单，请检查歌单 ID 或稍后重试' },
      { status: 502 },
    )
  }
}
