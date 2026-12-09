import dayjs from 'dayjs'

import type { RecordActivity } from '@/types'

type ActivityItem = { id: number; gameId: number; timestamp: number }

export type RecordActivityEvent =
  | (ActivityItem & { kind: 'added'; timeKnown: boolean })
  | (ActivityItem & { kind: 'status' } & Omit<RecordActivity['statusChanges'][number], 'changedAt'>)
  | (ActivityItem & {
      kind: 'session'
      startTime: number | null
      endTime: number | null
      seconds: number | null
      crossesMidnight: boolean
      wholeSessionDuration: boolean
    })

export type RecordActivityDay = { date: string; events: RecordActivityEvent[] }
export type RecordActivityFilter = 'all' | RecordActivityEvent['kind']

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const dateKey = (timestamp: number) => dayjs(timestamp).format('YYYY-MM-DD')

export function normalizeRecordActivityKeyword(value: string) {
  return value.normalize('NFKC').trim().toLowerCase()
}

export function filterRecordActivityDays(
  days: RecordActivityDay[],
  games: RecordActivity['games'],
  kind: RecordActivityFilter,
  normalizedKeyword: string,
): RecordActivityDay[] {
  if (kind === 'all' && !normalizedKeyword) return days

  const matchedGames = normalizedKeyword
    ? new Set(
        Object.entries(games).flatMap(([id, { title, originalTitle }]) => {
          const matches = [title, originalTitle ?? ''].some((name) =>
            normalizeRecordActivityKeyword(name).includes(normalizedKeyword),
          )
          return matches ? [Number(id)] : []
        }),
      )
    : null

  return days.flatMap((day) => {
    const events = day.events.filter(
      (event) =>
        (kind === 'all' || event.kind === kind) &&
        (!matchedGames || matchedGames.has(event.gameId)),
    )
    if (!events.length) return []
    return [events.length === day.events.length ? day : { ...day, events }]
  })
}

export function groupRecordActivity({
  sessions,
  statusChanges,
  additions,
}: RecordActivity): RecordActivityDay[] {
  const days = new Map<string, RecordActivityEvent[]>()

  function addEvent(event: RecordActivityEvent) {
    const date = dateKey(event.timestamp)
    const events = days.get(date)
    if (events) events.push(event)
    else days.set(date, [event])
  }

  for (const session of sessions) {
    const rawDate = session.playDate?.trim()
    if (!rawDate) continue

    const dateOnly = DATE_ONLY.test(rawDate)
    const start = dayjs(rawDate).valueOf()
    if (!Number.isFinite(start) || (dateOnly && dateKey(start) !== rawDate)) continue

    const { id, gameId } = session
    const seconds = Math.max(0, Math.floor(session.durationSeconds ?? 0))
    const end = !dateOnly && session.endedAt ? dayjs(session.endedAt).valueOf() : NaN
    const knownEnd = Number.isFinite(end) && end >= start
    const crossesMidnight = knownEnd && end > start && dateKey(start) !== dateKey(end - 1)

    if (!crossesMidnight) {
      addEvent({
        kind: 'session',
        id,
        gameId,
        timestamp: start,
        seconds,
        startTime: dateOnly ? null : start,
        endTime: knownEnd ? end : null,
        crossesMidnight: false,
        wholeSessionDuration: false,
      })
      continue
    }

    // The tracker may only count time in the foreground. Endpoints alone cannot tell which day it occurred on.
    const coversWholeInterval = Math.abs((end - start) / 1000 - seconds) <= 1
    let allocatedSeconds = 0
    let cursor = start
    while (cursor < end) {
      const midnight = dayjs(cursor).startOf('day').add(1, 'day').valueOf()
      const segmentEnd = Math.min(end, midnight)
      const cumulative =
        segmentEnd === end ? seconds : Math.min(seconds, Math.round((segmentEnd - start) / 1000))
      addEvent({
        kind: 'session',
        id,
        gameId,
        timestamp: cursor,
        startTime: cursor,
        endTime: segmentEnd,
        seconds: coversWholeInterval
          ? cumulative - allocatedSeconds
          : cursor === start
            ? seconds
            : null,
        crossesMidnight: true,
        wholeSessionDuration: !coversWholeInterval && cursor === start,
      })
      allocatedSeconds = cumulative
      cursor = segmentEnd
    }
  }

  for (const { changedAt, ...change } of statusChanges) {
    const timestamp = dayjs(changedAt).valueOf()
    if (Number.isFinite(timestamp)) addEvent({ ...change, kind: 'status', timestamp })
  }

  for (const { gameId, addedAt } of additions) {
    const raw = addedAt.trim()
    if (!raw) continue
    const timestamp = dayjs(raw).valueOf()
    const dateOnly = DATE_ONLY.test(raw)
    if (!Number.isFinite(timestamp) || (dateOnly && dateKey(timestamp) !== raw)) continue
    addEvent({ kind: 'added', id: gameId, gameId, timestamp, timeKnown: !dateOnly })
  }

  return [...days]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, events]) => ({
      date,
      events: events.sort((a, b) => b.timestamp - a.timestamp || b.id - a.id),
    }))
}
