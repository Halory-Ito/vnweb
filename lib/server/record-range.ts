import { and, gte, lt, sql } from 'drizzle-orm'

import { GameRecordTable } from '@/db/schema'

import type { Dayjs } from 'dayjs'

// 索引先缩小读取范围，保留相邻日期以覆盖时区差异，调用方按本地时间精确过滤。
export function recordRange(start: Dayjs, end: Dayjs) {
  return and(
    gte(GameRecordTable.playDate, start.subtract(1, 'day').format('YYYY-MM-DD')),
    lt(GameRecordTable.playDate, end.add(2, 'day').format('YYYY-MM-DD')),
  )
}

// 带时区的时间戳换算为本地日期，无时区的历史记录保留原日期。
const date = GameRecordTable.playDate
const zoned = sql`(${date} glob '*[Zz]' or ${date} glob '*[+-]??:??')`
export const localRecordDay = sql<string>`case when ${zoned} then date(${date},'localtime') else date(${date}) end`
export const localRecordHour = sql<string>`case when ${zoned} then strftime('%H',${date},'localtime') else strftime('%H',${date}) end`
