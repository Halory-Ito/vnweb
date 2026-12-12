'use client'

import dayjs from 'dayjs'
import { useMemo, useState } from 'react'

import { calcCurrentStreak } from '../lib/heatmap-utils'

import type { DashboardStats } from '../dashboard-api'

export function usePlayHeatmap(stats?: DashboardStats) {
  const [selectedYear, selectYear] = useState<number | null>(null)
  const { periods, byDate, currentStreak, weekSeconds } = useMemo(() => {
    const today = dayjs(stats?.today)
    const byDate = new Map<string, number>()
    const years = new Map<number, Set<number>>([[today.year(), new Set()]])
    for (const { date, seconds } of stats?.days ?? []) {
      byDate.set(date, seconds)
      const year = Number(date.slice(0, 4))
      const months = years.get(year) ?? new Set<number>()
      months.add(Number(date.slice(5, 7)))
      years.set(year, months)
    }
    const periods = Array.from(years, ([year, months]) => ({
      year,
      months: Array.from(months).sort((a, b) => a - b),
    })).sort((a, b) => b.year - a.year)
    const overview = !stats
      ? []
      : Array.from({ length: 365 }, (_, i) =>
          dayPoint(today.subtract(364 - i, 'day').format('YYYY-MM-DD'), byDate),
        )
    return {
      byDate,
      periods,
      currentStreak: calcCurrentStreak(overview),
      weekSeconds: overview.slice(-7).reduce((sum, d) => sum + d.seconds, 0),
    }
  }, [stats])
  const activeYear = selectedYear ?? dayjs(stats?.today).year()
  const data = useMemo(() => {
    if (!stats) return undefined
    const start = dayjs(String(activeYear) + '-01-01')
    const days = Array.from({ length: start.add(1, 'year').diff(start, 'day') }, (_, i) =>
      dayPoint(start.add(i, 'day').format('YYYY-MM-DD'), byDate),
    )
    return { year: activeYear, days, totalSeconds: days.reduce((sum, d) => sum + d.seconds, 0) }
  }, [activeYear, byDate, stats])
  return {
    periods,
    activeYear,
    selectYear,
    weekSeconds,
    currentStreak,
    year: { data, isError: false, isFetching: false },
  }
}
function dayPoint(date: string, byDate: Map<string, number>) {
  const seconds = byDate.get(date) ?? 0
  return { date, seconds, hours: Number((seconds / 3600).toFixed(2)) }
}
