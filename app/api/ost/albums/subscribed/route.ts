import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { listNeteaseSubscribedAlbums } from '@/lib/server/netease-album-sublist'
import { NeteasePlaylistError } from '@/lib/server/netease-playlists'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'

const querySchema = z.object({
  uid: z
    .string()
    .trim()
    .refine((value) => value === '' || /^\d{1,20}$/.test(value), '请输入有效的网易云用户 ID')
    .default(''),
  service: z.enum(['enhanced', 'meting']).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
})

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const parsed = querySchema.safeParse({
    uid: searchParams.get('uid') ?? '',
    service: searchParams.get('service') || undefined,
    page: searchParams.get('page') ?? undefined,
    pageSize: searchParams.get('pageSize') ?? undefined,
  })
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || '无效的收藏专辑查询参数' },
      { status: 400 },
    )
  }

  const { uid, service, page, pageSize } = parsed.data
  const enabled =
    service === 'meting' || service === 'enhanced'
      ? await isPlatformEnabledOnServer(service, 'music-service')
      : (await isPlatformEnabledOnServer('meting', 'music-service')) ||
        (await isPlatformEnabledOnServer('enhanced', 'music-service'))
  if (!enabled) return Response.json({ error: '该音乐服务未启用' }, { status: 403 })

  try {
    return NextResponse.json({
      data: await listNeteaseSubscribedAlbums({
        uid,
        prefer: service === 'meting' ? 'meting' : 'enhanced',
        page,
        pageSize,
      }),
    })
  } catch (error) {
    if (error instanceof NeteasePlaylistError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    return NextResponse.json({ error: '收藏专辑暂时不可用，请稍后重试' }, { status: 502 })
  }
}
