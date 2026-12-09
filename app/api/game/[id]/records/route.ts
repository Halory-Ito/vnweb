import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { GameInfoTable, GamePlayTable, GameRecordTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { ensureDatabaseMigrated } from '@/lib/server/database-migrate'
import { getLatestTimerEndAt } from '@/lib/server/game-last-run'

type RecordPayloadItem = {
  id?: string
  startAt?: string
  endAt?: string
}

const toRecordView = (record: { id: number; playDate: string | null; playTime: number | null }) => {
  const rawStart = record.playDate || ''
  const startDate = new Date(rawStart)
  const isValidStart = !Number.isNaN(startDate.getTime())
  const safeStartDate = isValidStart ? startDate : new Date(0)
  const durationSeconds = Math.max(0, Number(record.playTime || 0))
  const endDate = new Date(safeStartDate.getTime() + durationSeconds * 1000)

  return {
    id: record.id,
    startAt: safeStartDate.toISOString(),
    endAt: endDate.toISOString(),
    durationSeconds,
  }
}

const getRecords = async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await context.params
    const gameId = Number(id)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: 'Invalid game id' }, { status: 400 })
    }

    const gameRows = await db
      .select({ id: GameInfoTable.id })
      .from(GameInfoTable)
      .where(eq(GameInfoTable.id, gameId))
      .limit(1)

    if (!gameRows[0]) {
      return NextResponse.json({ error: 'Game not found' }, { status: 404 })
    }

    const recordRows = await db
      .select({
        id: GameRecordTable.id,
        playDate: GameRecordTable.playDate,
        playTime: GameRecordTable.playTime,
      })
      .from(GameRecordTable)
      .where(eq(GameRecordTable.gameId, gameId))

    const records = recordRows.map(toRecordView).sort((a, b) => {
      const endDiff = new Date(b.endAt).getTime() - new Date(a.endAt).getTime()
      if (endDiff !== 0) return endDiff
      const startDiff = new Date(b.startAt).getTime() - new Date(a.startAt).getTime()
      if (startDiff !== 0) return startDiff
      return b.id - a.id
    })
    const totalPlayTime = records.reduce((sum, item) => sum + item.durationSeconds, 0)

    return NextResponse.json({
      data: {
        records,
        totalPlayTime,
      },
    })
  } catch (error) {
    console.error('Get game records failed:', error)
    return NextResponse.json({ error: 'Failed to query game records' }, { status: 500 })
  }
}

const updateRecords = async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await context.params
    const gameId = Number(id)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: 'Invalid game id' }, { status: 400 })
    }

    const gameRows = await db
      .select({ id: GameInfoTable.id })
      .from(GameInfoTable)
      .where(eq(GameInfoTable.id, gameId))
      .limit(1)

    if (!gameRows[0]) {
      return NextResponse.json({ error: 'Game not found' }, { status: 404 })
    }

    const payload = (await req.json().catch(() => ({}))) as {
      records?: RecordPayloadItem[]
    }

    const nextRecords = Array.isArray(payload.records) ? payload.records : []
    await ensureDatabaseMigrated()

    const { totalPlayTime, latestTimerEndAt } = await db.transaction(async (tx) => {
      const existing = await tx
        .select()
        .from(GameRecordTable)
        .where(eq(GameRecordTable.gameId, gameId))
      const recordsById = new Map(existing.map((record) => [record.id, record]))
      const normalized = nextRecords.map((item, index) => {
        const startDate = new Date(item.startAt || '')
        const endDate = new Date(item.endAt || '')

        if (
          Number.isNaN(startDate.getTime()) ||
          Number.isNaN(endDate.getTime()) ||
          endDate.getTime() < startDate.getTime()
        ) {
          throw new Error(`Invalid record at index ${index}`)
        }

        const startAt = startDate.toISOString()
        const endAt = endDate.toISOString()
        const previous = recordsById.get(Number(item.id))
        if (previous) {
          const view = toRecordView(previous)
          if (view.startAt === startAt && view.endAt === endAt) {
            return {
              playDate: previous.playDate,
              playTime: previous.playTime,
              endedAt: previous.endedAt,
            }
          }
        }
        return {
          playDate: startAt,
          playTime: Math.floor((endDate.getTime() - startDate.getTime()) / 1000),
          endedAt: endAt,
        }
      })

      const totalPlayTime = normalized.reduce((sum, item) => sum + (item.playTime ?? 0), 0)
      const latestTimerEndAt = getLatestTimerEndAt(normalized)

      await tx.delete(GameRecordTable).where(eq(GameRecordTable.gameId, gameId))

      if (normalized.length > 0) {
        await tx.insert(GameRecordTable).values(
          normalized.map((item) => ({
            gameId,
            playDate: item.playDate,
            playTime: item.playTime,
            endedAt: item.endedAt,
          })),
        )
      }

      const playRows = await tx
        .select({ id: GamePlayTable.id, isRunning: GamePlayTable.isRunning })
        .from(GamePlayTable)
        .where(eq(GamePlayTable.gameId, gameId))
        .limit(1)

      const play = playRows[0]
      if (play) {
        await tx
          .update(GamePlayTable)
          .set({
            totalPlayTime,
            ...((play.isRunning ?? 0) !== 1 ? { lastLaunchedAt: latestTimerEndAt } : {}),
          })
          .where(eq(GamePlayTable.id, play.id))
      } else {
        await tx.insert(GamePlayTable).values({
          gameId,
          totalPlayTime,
          lastLaunchedAt: latestTimerEndAt,
        })
      }
      return { totalPlayTime, latestTimerEndAt }
    })

    return NextResponse.json({
      data: {
        updated: true,
        totalPlayTime,
        lastLaunchedAt: latestTimerEndAt,
      },
    })
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || 'Failed to update game records' },
      { status: 500 },
    )
  }
}

export { getRecords as GET, updateRecords as PUT }
