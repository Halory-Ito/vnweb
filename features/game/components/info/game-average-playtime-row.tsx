'use client'

import { useGameAveragePlaytime } from '../../hooks/use-game-average-playtime'
import { Skeleton } from '@/components/ui/skeleton'

type GameAveragePlaytimeRowProps = {
  gameId: number
  externalSourceIds?: string
}

const tagClassName =
  'bg-background text-foreground dark:bg-input/30 dark:border-input relative inline-flex overflow-hidden rounded-md border px-2 py-0.5 text-xs shadow-xs tabular-nums'

export default function GameAveragePlaytimeRow({
  gameId,
  externalSourceIds,
}: GameAveragePlaytimeRowProps) {
  const { items, isLoading } = useGameAveragePlaytime(gameId, externalSourceIds)

  return (
    <div className="flex gap-2 text-sm">
      <span className="w-24 shrink-0">平均时长</span>
      <div className="flex flex-wrap items-center gap-1.5">
        {isLoading ? (
          <Skeleton className="h-5 w-24 rounded-md" />
        ) : items.length > 0 ? (
          items.map((item) => (
            <span
              key={`${item.provider}-${item.externalId}`}
              data-slot="button"
              data-surface="button"
              data-variant="outline"
              title={item.detailText}
              className={tagClassName}
            >
              {item.displayText}
            </span>
          ))
        ) : (
          <span
            data-slot="button"
            data-surface="button"
            data-variant="outline"
            className={tagClassName}
          >
            -
          </span>
        )}
      </div>
    </div>
  )
}
