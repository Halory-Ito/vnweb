import { sql } from 'drizzle-orm'

import { getTimerRecordEndMs } from './game-last-run'
import { GameRecordTable as records } from '@/db/schema'
import { db } from '@/lib/drizzle'

// 同一时间打开游戏库和收藏夹时复用正在进行的查询，写入后不复用旧结果。
let pending: Promise<Map<number, string>> | undefined
export function latestGameRuns() {
  return (pending ??= readRuns().finally(() => {
    pending = undefined
  }))
}

async function readRuns() {
  const date = records.playDate
  // 只在数据库中聚合标准 UTC 时间戳，保留旧数据的 Date.parse 语义。
  const standard = sql`(${date} glob '????-??-??T??:??:??*Z' and julianday(${date}) is not null)`
  const rows = await db
    .select({
      gameId: records.gameId,
      end: sql<number>`max(round((julianday(${date}) - 2440587.5)*86400000) + max(0,coalesce(${records.playTime},0))*1000)`.mapWith(
        Number,
      ),
      legacyDate: sql<string | null>`case when not ${standard} then ${date} end`,
      legacyDuration: sql<number | null>`case when not ${standard} then ${records.playTime} end`,
    })
    .from(records)
    .groupBy(records.gameId, sql`case when not ${standard} then ${records.id} end`)
  const result = new Map<number, string>()
  for (const row of rows) {
    const end =
      row.legacyDate !== null
        ? getTimerRecordEndMs({ playDate: row.legacyDate, playTime: row.legacyDuration })
        : row.end
    if (end == null || !Number.isFinite(end)) continue
    const iso = new Date(end).toISOString()
    if ((result.get(row.gameId) ?? '') < iso) result.set(row.gameId, iso)
  }
  return result
}
