import { api } from '@/lib/request-utils'

type Entry = { gameId: number; title: string }
type Anniversaries = {
  birthdays: (Entry & { id: number; name: string; month: number | null; day: number | null })[]
  plays: (Entry & { date: string; seconds: number })[]
  memories: (Entry & { id: number; name: string | null; date: string })[]
}
export async function getAnniversaries(includeNsfw: boolean, ids: number[], signal: AbortSignal) {
  const res = await api.request<{ data: Anniversaries }>({
    method: 'POST',
    data: { ids },
    url: '/record/anniversaries',
    params: { includeNsfw },
    signal,
  })
  return res.data.data
}

export type DashboardStats = {
  gameCount: number
  completedCount: number
  totalPlayTime: number
  today: string
  days: { date: string; seconds: number }[]
}
export async function getDashboardStats(includeNsfw: boolean, signal: AbortSignal) {
  const res = await api.request<{ data: DashboardStats }>({
    method: 'GET',
    url: '/record/dashboard',
    params: { includeNsfw },
    signal,
  })
  return res.data.data
}
