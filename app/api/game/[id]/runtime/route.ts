import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { GamePlayTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getTrackedGameSnapshot } from '@/lib/server/game-tracker'
import { ensureGameTrackingSchema } from '@/lib/server/game-tracking-schema'

const getRuntime = async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await context.params
    const gameId = Number(id)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: 'Invalid game id' }, { status: 400 })
    }

    await ensureGameTrackingSchema()

    const playRows = await db
      .select({
        isRunning: GamePlayTable.isRunning,
        lastLaunchedAt: GamePlayTable.lastLaunchedAt,
        trackingLastSeenAt: GamePlayTable.trackingLastSeenAt,
        trackingActiveSeconds: GamePlayTable.trackingActiveSeconds,
      })
      .from(GamePlayTable)
      .where(eq(GamePlayTable.gameId, gameId))
      .limit(1)

    const play = playRows[0]
    if (!play || play.isRunning !== 1) {
      return NextResponse.json({
        data: {
          isRunning: false,
          currentSessionSeconds: 0,
          isWindowFocused: false,
        },
      })
    }

    const tracked = getTrackedGameSnapshot(gameId)
    const dbActiveSeconds = Math.max(0, Math.floor(play.trackingActiveSeconds ?? 0))
    const hasCheckpoint = Boolean(play.trackingLastSeenAt?.trim())
    const wallSeconds = play.lastLaunchedAt
      ? Math.max(0, Math.floor((Date.now() - new Date(play.lastLaunchedAt).getTime()) / 1000))
      : 0

    let currentSessionSeconds: number
    let isWindowFocused: boolean
    if (tracked) {
      currentSessionSeconds = Math.max(dbActiveSeconds, tracked.activeSeconds)
      isWindowFocused = tracked.isFocused
    } else if (hasCheckpoint) {
      currentSessionSeconds = dbActiveSeconds
      isWindowFocused = false
    } else {
      currentSessionSeconds = wallSeconds
      isWindowFocused = true
    }

    return NextResponse.json({
      data: {
        isRunning: true,
        currentSessionSeconds,
        isWindowFocused,
      },
    })
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || 'Failed to query runtime' },
      { status: 500 },
    )
  }
}

export { getRuntime as GET }
