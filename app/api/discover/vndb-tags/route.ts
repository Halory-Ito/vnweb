import { NextRequest, NextResponse } from 'next/server'

import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'
import { VNDBClient } from '@/lib/vndb-client'

type VndbTagResponse = {
  results?: Array<{
    id?: string
    name?: string
    category?: string
  }>
}

export async function GET(req: NextRequest) {
  const enabled = await isPlatformEnabledOnServer('vndb', 'library-import')
  if (!enabled) {
    return NextResponse.json({ error: 'VNDB 未启用此功能' }, { status: 403 })
  }

  const keyword = (req.nextUrl.searchParams.get('q') ?? '').trim()
  if (!keyword) {
    return NextResponse.json({ data: { items: [] } })
  }

  try {
    const response = await VNDBClient.request<VndbTagResponse>({
      method: 'POST',
      url: '/tag',
      data: {
        filters: ['search', '=', keyword],
        fields: 'id, name, category',
        sort: 'vn_count',
        reverse: true,
        results: 15,
      },
      timeout: 10000,
    })

    const items = (response.data.results ?? [])
      .filter((item): item is { id: string; name: string; category?: string } =>
        Boolean(item.id && item.name),
      )
      .map((item) => ({
        id: item.id,
        name: item.name,
        category: item.category ?? '',
      }))

    return NextResponse.json({ data: { items } })
  } catch {
    return NextResponse.json({ error: '检索 VNDB 标签失败' }, { status: 502 })
  }
}
