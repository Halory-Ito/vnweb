import { NextResponse } from 'next/server'

import { readGameRatingSyncAvailability, syncSavedGameRating } from '@/lib/server/game-rating-sync'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const gameId = Number((await context.params).id)
  if (!Number.isSafeInteger(gameId) || gameId <= 0) {
    return NextResponse.json({ error: 'Invalid game ID' }, { status: 400 })
  }
  return NextResponse.json(await readGameRatingSyncAvailability(gameId))
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const gameId = Number((await context.params).id)
  if (!Number.isSafeInteger(gameId) || gameId <= 0) {
    return NextResponse.json({ error: 'Invalid game ID' }, { status: 400 })
  }

  const payload: unknown = await request.json().catch(() => null)
  if (
    !payload ||
    typeof payload !== 'object' ||
    !('provider' in payload) ||
    !('rating' in payload) ||
    (payload.provider !== 'bangumi' && payload.provider !== 'vndb') ||
    typeof payload.rating !== 'number' ||
    !Number.isSafeInteger(payload.rating) ||
    payload.rating < 0 ||
    payload.rating > 10
  ) {
    return NextResponse.json({ error: 'Invalid rating sync request' }, { status: 400 })
  }

  if (!(await isPlatformEnabledOnServer(payload.provider, 'rating-sync'))) {
    return NextResponse.json({ error: '该平台的评分同步功能已在平台设置中关闭' }, { status: 403 })
  }

  return NextResponse.json(await syncSavedGameRating(gameId, payload.provider, payload.rating))
}
