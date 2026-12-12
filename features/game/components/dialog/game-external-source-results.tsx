'use client'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

import type { GameSearchItem } from '@/features/game/import-api/types'

type GameExternalSourceResultsProps = {
  provider: string
  items: GameSearchItem[]
  isFetching: boolean
  isError: boolean
  hasSearched: boolean
  existingKeySet: ReadonlySet<string>
  onChoose: (externalId: string) => void
}

export function GameExternalSourceResults({
  provider,
  items,
  isFetching,
  isError,
  hasSearched,
  existingKeySet,
  onChoose,
}: GameExternalSourceResultsProps) {
  return (
    <div aria-live="polite" className="min-h-40 flex-1 divide-y overflow-y-auto rounded-md border">
      {isFetching ? (
        <div className="space-y-3 p-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : isError ? (
        <div className="text-muted-foreground p-4 text-center text-sm">搜索失败，请稍后重试</div>
      ) : hasSearched && items.length === 0 ? (
        <div className="text-muted-foreground p-4 text-center text-sm">未找到匹配结果</div>
      ) : !hasSearched ? (
        <div className="text-muted-foreground p-4 text-center text-sm">输入关键字开始搜索</div>
      ) : (
        items.map((item) => {
          const alreadyAdded = existingKeySet.has(`${provider.toLowerCase()}:${item.id.trim()}`)
          const meta = [item.id, item.date, item.developer].filter(Boolean).join(' · ')

          return (
            <div
              key={item.id}
              className="enter-dialog flex items-center justify-between gap-3 px-3 py-2.5"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-medium" title={item.name || item.id}>
                  {item.name || item.id}
                </div>
                <div className="text-muted-foreground truncate text-xs" title={meta}>
                  {meta}
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
                disabled={alreadyAdded}
                onClick={() => onChoose(item.id)}
              >
                {alreadyAdded ? '已添加' : '选择'}
              </Button>
            </div>
          )
        })
      )}
    </div>
  )
}
