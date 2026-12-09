import { eq, sql } from 'drizzle-orm'

import { GameInfoTable, GamePlayTable, GameRecordTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { ensureDatabaseMigrated } from '@/lib/server/database-migrate'
import { getLatestTimerEndAt } from '@/lib/server/game-last-run'
import { backupGameSave } from '@/lib/server/game-save-backup'
import { ensureGameTrackingSchema } from '@/lib/server/game-tracking-schema'

export type FinalizeGameSessionResult = {
  finalized: boolean
  elapsedSeconds: number
}

const globalForFinalize = globalThis as typeof globalThis & {
  __vnwebInFlightGameFinalizations?: Map<number, Promise<FinalizeGameSessionResult>>
}

function getInFlightMap(): Map<number, Promise<FinalizeGameSessionResult>> {
  if (!globalForFinalize.__vnwebInFlightGameFinalizations) {
    globalForFinalize.__vnwebInFlightGameFinalizations = new Map<
      number,
      Promise<FinalizeGameSessionResult>
    >()
  }
  return globalForFinalize.__vnwebInFlightGameFinalizations
}

type FinalizeOptions = {
  endedAt?: Date
  recovering?: boolean
  resumeAt?: Date
  activeSeconds?: number
}

const safeDiffSeconds = (start: string, end: Date) => {
  const startDate = new Date(start)
  if (Number.isNaN(startDate.getTime())) {
    return 0
  }

  const seconds = Math.floor((end.getTime() - startDate.getTime()) / 1000)
  return Math.max(0, seconds)
}

async function runFinalizeGameSession(
  gameId: number,
  options?: FinalizeOptions,
): Promise<FinalizeGameSessionResult> {
  const { getTrackedGameSnapshot, stopTrackingGame } = await import('@/lib/server/game-tracker')
  const trackedSnapshot = getTrackedGameSnapshot(gameId)
  stopTrackingGame(gameId)

  await ensureDatabaseMigrated()
  await ensureGameTrackingSchema()

  const result = await db.transaction(async (tx) => {
    const rows = await tx
      .select({
        id: GamePlayTable.id,
        isRunning: GamePlayTable.isRunning,
        lastLaunchedAt: GamePlayTable.lastLaunchedAt,
        trackingLastSeenAt: GamePlayTable.trackingLastSeenAt,
        trackingActiveSeconds: GamePlayTable.trackingActiveSeconds,
      })
      .from(GamePlayTable)
      .where(eq(GamePlayTable.gameId, gameId))
      .limit(1)

    const play = rows[0]
    if (!play || play.isRunning !== 1) {
      return { finalized: false, elapsedSeconds: 0 }
    }

    const rawEnd = options?.endedAt ?? new Date()
    const launchMs = play.lastLaunchedAt ? Date.parse(play.lastLaunchedAt) : Number.NaN
    const endedAt =
      Number.isFinite(launchMs) && rawEnd.getTime() < launchMs ? new Date(launchMs) : rawEnd
    const endedAtIso = endedAt.toISOString()
    const wallSeconds = safeDiffSeconds(play.lastLaunchedAt || '', endedAt)

    const dbActiveSeconds = Math.max(0, Math.floor(play.trackingActiveSeconds ?? 0))
    const hasCheckpoint = Boolean(play.trackingLastSeenAt?.trim())

    let elapsedSeconds: number
    if (typeof options?.activeSeconds === 'number' && Number.isFinite(options.activeSeconds)) {
      elapsedSeconds = Math.max(0, Math.floor(options.activeSeconds))
    } else if (trackedSnapshot) {
      elapsedSeconds = Math.max(dbActiveSeconds, trackedSnapshot.activeSeconds)
    } else if (hasCheckpoint) {
      elapsedSeconds = dbActiveSeconds
    } else {
      elapsedSeconds = wallSeconds
    }

    const hasRecord = elapsedSeconds > 0
    if (hasRecord)
      await tx.insert(GameRecordTable).values({
        gameId,
        playTime: elapsedSeconds,
        playDate: play.lastLaunchedAt || endedAtIso,
        endedAt: endedAtIso,
      })

    const allRecords = await tx
      .select({
        playDate: GameRecordTable.playDate,
        playTime: GameRecordTable.playTime,
      })
      .from(GameRecordTable)
      .where(eq(GameRecordTable.gameId, gameId))

    const latestTimerEndAt = getLatestTimerEndAt(allRecords) || endedAtIso

    await tx
      .update(GamePlayTable)
      .set({
        totalPlayTime: sql`${GamePlayTable.totalPlayTime} + ${elapsedSeconds}`,
        playCount: sql`${GamePlayTable.playCount} + ${hasRecord ? 1 : 0}`,
        lastLaunchedAt: options?.resumeAt?.toISOString() ?? latestTimerEndAt,
        trackingLastSeenAt: options?.resumeAt?.toISOString() ?? '',
        trackingActiveSeconds: 0,
        isRunning: options?.resumeAt ? 1 : 0,
        ...(options?.resumeAt ? {} : { pid: 0 }),
      })
      .where(eq(GamePlayTable.id, play.id))

    return { finalized: true, elapsedSeconds }
  })

  if (!result.finalized || options?.resumeAt) return result

  // 游戏结束时备份存档
  try {
    const gameInfo = await db
      .select({
        name: GameInfoTable.name,
        saveDir: GameInfoTable.saveDir,
      })
      .from(GameInfoTable)
      .where(eq(GameInfoTable.id, gameId))
      .limit(1)

    if (gameInfo[0]?.saveDir) {
      await backupGameSave(gameId, gameInfo[0].saveDir)
    }
  } catch (error) {
    console.error('[GameSession] Save backup failed:', error)
  }

  return result
}

export const finalizeGameSession = (
  gameId: number,
  options?: FinalizeOptions,
): Promise<FinalizeGameSessionResult> => {
  const inFlight = getInFlightMap()
  const existing = inFlight.get(gameId)
  if (existing) {
    return existing
  }

  const task = runFinalizeGameSession(gameId, options).finally(() => {
    if (inFlight.get(gameId) === task) {
      inFlight.delete(gameId)
    }
  })

  inFlight.set(gameId, task)
  return task
}
