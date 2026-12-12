import { useQuery } from '@tanstack/react-query'

import { gameRuntimeQuery } from '@/lib/game-library-queries'

import type { GameDetail } from '@/types'

// 复用运行状态轮询，仅在显示的小时数发生变化时更新。
export function usePlayTimeText(game: GameDetail, running: boolean) {
  const format = (seconds: number) =>
    (Math.max(0, game.totalPlayTime + (running ? seconds : 0)) / 3600).toFixed(1) + ' 小时'
  const { data } = useQuery({
    ...gameRuntimeQuery(game.id),
    enabled: false,
    select: (runtime) => format(runtime.currentSessionSeconds),
  })
  return data ?? format(game.currentSessionSeconds)
}
