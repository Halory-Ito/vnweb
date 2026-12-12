import { api } from '@/lib/request-utils'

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
