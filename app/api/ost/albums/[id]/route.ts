import { NextRequest, NextResponse } from 'next/server'

import { getOstAlbum } from '@/lib/server/ost-albums'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isPlatformEnabledOnServer('enhanced', 'music-service')))
    return Response.json({ error: '该音乐服务未启用' }, { status: 403 })
  const { id } = await params
  if (!/^\d{1,16}$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) <= 0)
    return NextResponse.json({ error: '无效的专辑 ID' }, { status: 400 })
  try {
    return NextResponse.json({ data: await getOstAlbum(id) })
  } catch {
    return NextResponse.json(
      { error: '无法读取完整专辑，请检查专辑 ID 或稍后重试' },
      { status: 502 },
    )
  }
}
