'use client'

import { useQuery } from '@tanstack/react-query'
import { useAtomValue } from 'jotai'

import { getDashboardStats } from '../dashboard-api'
import { showNsfwAtom } from '@/atom/global'

export function useDashboardGames() {
  const includeNsfw = useAtomValue(showNsfwAtom)
  // 复用游戏库的失效前缀，避免载入封面、搜索字段和每款游戏的最近运行时间。
  return useQuery({
    queryKey: ['game-cards', 'dashboard', includeNsfw],
    queryFn: ({ signal }) => getDashboardStats(includeNsfw, signal),
    staleTime: 30000,
  })
}
