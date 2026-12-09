import { api } from '@/lib/request-utils'

import type {
  RecordActivity,
  RecordDayGame,
  RecordHeatmapPeriods,
  RecordOverviewStats,
  RecordPlayHeatmap,
  RecordPlayHeatmapMonth,
  RecordPlayHeatmapYear,
} from '@/types'

export const recordActivityQueryKey = ['record-activity'] as const

export async function getRecordActivityApi(includeNsfw: boolean, signal?: AbortSignal) {
  const response = await api.request<{ data: RecordActivity }>({
    method: 'GET',
    url: '/record/activity',
    params: { includeNsfw },
    signal,
  })

  return response.data.data
}

export async function getRecordDayGames(date: string, includeNsfw: boolean) {
  const response = await api.request<{ data: RecordDayGame[] }>({
    method: 'GET',
    url: '/record/day',
    params: { date, includeNsfw },
  })

  return response.data.data
}

export const getRecordOverviewStatsApi = async () => {
  const response = await api.get<{ data: RecordOverviewStats }>('/record/overview/stats')

  return response.data.data
}

export const getPlayHeatmapApi = async (days = 365) => {
  const response = await api.get<{ data: RecordPlayHeatmap }>('/record/heatmap', {
    params: { days },
  })

  return response.data.data
}

export const getPlayHeatmapPeriodsApi = async () => {
  const response = await api.get<{ data: RecordHeatmapPeriods }>('/record/heatmap/periods')

  return response.data.data
}

export const getPlayHeatmapMonthApi = async (params?: { year?: number; month?: number }) => {
  const response = await api.get<{ data: RecordPlayHeatmapMonth }>('/record/heatmap/month', {
    params: {
      year: params?.year ?? '',
      month: params?.month ?? '',
    },
  })

  return response.data.data
}

export async function getPlayHeatmapYearApi(year: number) {
  const response = await api.request<{ data: RecordPlayHeatmapYear }>({
    method: 'GET',
    url: '/record/year-report',
    params: { year },
  })

  return response.data.data
}
