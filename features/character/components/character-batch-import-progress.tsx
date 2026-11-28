'use client'

import { Progress } from '@/components/ui/progress'

import type { CharacterBatchImportProgress as ProgressState } from '@/features/character/hooks/use-character-batch-import'

type CharacterBatchImportProgressProps = {
  progress: ProgressState
  isImporting: boolean
}

export function CharacterBatchImportProgress({
  progress,
  isImporting,
}: CharacterBatchImportProgressProps) {
  const percent = progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0

  const stats = [
    { label: '已导入游戏', value: progress.importedGames },
    { label: '角色总数', value: progress.totalCharacters },
    { label: '已跳过', value: progress.skippedGames },
    { label: '失败', value: progress.failedGames },
  ]

  return (
    <div className="bg-muted/30 space-y-3 rounded-xl p-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="min-w-0 flex-1 truncate font-medium">
          {isImporting ? `正在导入：${progress.currentGameTitle}` : '导入统计'}
        </span>
        <span className="text-muted-foreground shrink-0 tabular-nums">
          {progress.current} / {progress.total}
        </span>
      </div>

      <Progress value={percent} className="h-2" />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-background/60 rounded-lg px-2.5 py-1.5">
            <div className="text-muted-foreground text-xs">{stat.label}</div>
            <div className="text-sm font-semibold tabular-nums">{stat.value}</div>
          </div>
        ))}
      </div>

      {progress.issues.length > 0 ? (
        <div className="max-h-28 space-y-1 overflow-y-auto pt-1 text-xs">
          {progress.issues.map((issue) => (
            <div
              key={`${issue.gameId}-${issue.reason}`}
              className="text-muted-foreground flex items-center justify-between gap-2"
            >
              <span className="text-foreground min-w-0 truncate">{issue.title}</span>
              <span className="shrink-0">{issue.reason}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
