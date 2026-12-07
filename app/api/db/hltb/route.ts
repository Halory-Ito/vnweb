import { NextRequest, NextResponse } from 'next/server'

import { searchHltbGameList } from '@/lib/server/howlongtobeat'

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      keyword?: string
    }
    const keyword = (body.keyword ?? '').trim()
    const offset = Number(req.nextUrl.searchParams.get('offset') ?? '0')
    const limit = Number(req.nextUrl.searchParams.get('limit') ?? '10')

    if (!keyword) {
      return NextResponse.json({ total: 0, items: [] })
    }

    const result = await searchHltbGameList(
      keyword,
      Number.isFinite(offset) ? offset : 0,
      Number.isFinite(limit) ? limit : 10,
    )
    return NextResponse.json(result)
  } catch (error) {
    console.error('Search HLTB games failed:', error)
    return NextResponse.json({ error: '搜索 HowLongToBeat 失败' }, { status: 500 })
  }
}
