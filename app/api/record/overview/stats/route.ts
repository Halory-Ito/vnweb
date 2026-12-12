import { count, countDistinct, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'

import {
  CharacterTable,
  GameInfoTable,
  GameOstTable,
  GamePlayTable,
  GamePvTable,
  GameQuoteTable,
  GameRecordTable,
} from '@/db/schema'
import { db } from '@/lib/drizzle'
import { localRecordDay, localRecordHour } from '@/lib/server/record-range'

const SESSION_DURATION_BUCKETS = [
  { label: '0–<30 分钟' },
  { label: '30–<60 分钟' },
  { label: '1–<2 小时' },
  { label: '2–<4 小时' },
  { label: '4 小时及以上' },
] as const

const getOverviewStats = async () => {
  try {
    const [[characters], [osts], [pvs], [quotes]] = await Promise.all([
      db.select({ total: count() }).from(CharacterTable),
      db.select({ total: count() }).from(GameOstTable),
      db.select({ total: count() }).from(GamePvTable),
      db.select({ total: count() }).from(GameQuoteTable),
    ])
    const plays = await db
      .select({
        gameId: GamePlayTable.gameId,
        totalPlayTime: GamePlayTable.totalPlayTime,
        playCount: GamePlayTable.playCount,
        rating: GamePlayTable.rating,
      })
      .from(GamePlayTable)

    const duration = GameRecordTable.playTime
    const bucket = sql<number>`case when ${duration} is null or ${duration}<=0 then -1
      when ${duration}<1800 then 0 when ${duration}<3600 then 1
      when ${duration}<7200 then 2 when ${duration}<14400 then 3 else 4 end`
    const [[{ totalDays }], distribution] = await Promise.all([
      db.select({ totalDays: countDistinct(localRecordDay) }).from(GameRecordTable),
      db
        .select({
          hour: localRecordHour,
          bucket,
          n: count(),
          seconds: sql<number>`sum(max(0,coalesce(${duration},0)))`.mapWith(Number),
        })
        .from(GameRecordTable)
        .groupBy(localRecordHour, bucket),
    ])

    const totalPlaySeconds = plays.reduce(
      (sum, item) => sum + Math.max(0, Number(item.totalPlayTime || 0)),
      0,
    )
    const totalPlayTime = Number((totalPlaySeconds / 3600).toFixed(2))

    const totalPlayCount = plays.reduce(
      (sum, item) => sum + Math.max(0, Number(item.playCount || 0)),
      0,
    )

    const sessionDurationDistribution = SESSION_DURATION_BUCKETS.map(({ label }) => ({
      label,
      count: 0,
    }))
    const hourBucket = new Map<number, number>()

    for (let i = 0; i < 24; i += 1) {
      hourBucket.set(i, 0)
    }

    for (const row of distribution) {
      if (row.hour === null || row.bucket < 0) continue
      const hour = Number(row.hour)
      sessionDurationDistribution[row.bucket].count += row.n
      hourBucket.set(hour, (hourBucket.get(hour) ?? 0) + row.seconds)
    }

    const hourlyTimeDistribution = Array.from(hourBucket.entries()).map(([hour, seconds]) => ({
      label: `${String(hour).padStart(2, '0')}:00`,
      hours: Number((seconds / 3600).toFixed(2)),
    }))

    const peakHour = hourlyTimeDistribution.reduce(
      (max, item, index) => {
        if (item.hours > max.hours) {
          return { index, hours: item.hours }
        }
        return max
      },
      { index: 0, hours: -1 },
    ).index

    const peakHourLabel = `${String(peakHour).padStart(2, '0')}:00 - ${String(
      (peakHour + 1) % 24,
    ).padStart(2, '0')}:00`

    const gameRows = await db
      .select({
        id: GameInfoTable.id,
        name: GameInfoTable.name,
        nameCn: GameInfoTable.nameCn,
        cover: GameInfoTable.cover,
      })
      .from(GameInfoTable)

    const gameMap = new Map(gameRows.map((item) => [item.id, item]))

    const playTimeRank = plays
      .map((item) => {
        const game = gameMap.get(item.gameId)
        if (!game) {
          return null
        }

        return {
          id: String(game.id),
          cover: game.cover || '/cover/wa2.jpg',
          title: game.nameCn || game.name || `游戏 ${game.id}`,
          stat: Number((Math.max(0, Number(item.totalPlayTime || 0)) / 3600).toFixed(2)),
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.stat - a.stat)

    const ratingRank = plays
      .map((item) => {
        const game = gameMap.get(item.gameId)
        if (!game) {
          return null
        }

        const rating = Math.max(0, Number(item.rating || 0))
        if (rating <= 0) {
          return null
        }

        return {
          id: String(game.id),
          cover: game.cover || '/cover/wa2.jpg',
          title: game.nameCn || game.name || `游戏 ${game.id}`,
          stat: Number(rating.toFixed(1)),
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.stat - a.stat)

    return NextResponse.json({
      data: {
        totalGames: gameRows.length,
        totalPlayTime,
        totalDays,
        totalPlayCount,
        totalCharacters: characters.total,
        totalOsts: osts.total,
        totalPvs: pvs.total,
        totalQuotes: quotes.total,
        sessionDurationDistribution,
        hourlyTimeDistribution,
        peakHourLabel,
        playTimeRank,
        ratingRank,
      },
    })
  } catch (error) {
    console.error('Get overview stats failed:', error)
    return NextResponse.json({ error: 'Failed to fetch overview stats' }, { status: 500 })
  }
}

export { getOverviewStats as GET }
