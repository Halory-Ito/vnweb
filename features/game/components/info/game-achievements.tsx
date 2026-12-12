import { RefreshCwIcon } from 'lucide-react'
import Link from 'next/link'

import { useGameAchievements } from '../../hooks/use-game-achievements'
import { SteamAchievementCard } from './steam-achievement-card'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { getGuideProgressColor, GUIDE_PROGRESS_BAR_CLASS } from '@/features/guide'
import { enterCards } from '@/lib/content-entrance'
import { cn } from '@/lib/utils'

const ACHIEVEMENT_GRID_CLASS =
  'grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-3 sm:gap-4'

export default function GameAchievements({ gameId }: { gameId: number }) {
  const { data, isLoading, isError, isFetching, refresh, visibleItems, hasMore, loadMore } =
    useGameAchievements(gameId)

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3" role="status" aria-label="正在加载 Steam 成就">
        <Skeleton className="h-24 w-full rounded-xl" />
        <div className={ACHIEVEMENT_GRID_CLASS}>
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  if (data === undefined) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle role="alert">加载 Steam 成就失败</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isFetching}
            onClick={() => void refresh()}
          >
            重试
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  if (data === null) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>此游戏尚未绑定 Steam</EmptyTitle>
        </EmptyHeader>
      </Empty>
    )
  }

  const { items, detailsStatus, progress, globalRatesAvailable } = data
  const isEmpty = !items.length && (detailsStatus === 'available' || globalRatesAvailable)

  if (!items.length) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{isEmpty ? '这款游戏暂无 Steam 成就' : '暂时无法获取 Steam 成就'}</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isFetching}
              onClick={() => void refresh()}
            >
              <RefreshCwIcon
                data-icon="inline-start"
                className={isFetching ? 'motion-safe:animate-spin' : undefined}
              />
              {isEmpty ? '刷新' : '重试'}
            </Button>
            {detailsStatus === 'missing-key' ? (
              <Button asChild variant="outline" size="sm">
                <Link href="/settings/sync">前往平台设置</Link>
              </Button>
            ) : null}
          </div>
        </EmptyContent>
      </Empty>
    )
  }

  const progressPercent =
    progress.status === 'available' && progress.total
      ? (progress.unlocked / progress.total) * 100
      : null

  return (
    <section aria-labelledby="steam-achievements-title" className="flex min-w-0 flex-col gap-4">
      <div className="dark:border-input dark:bg-input/20 flex flex-col gap-3 rounded-xl border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="steam-achievements-title" className="text-base font-semibold">
            Steam 成就
          </h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isFetching}
            onClick={() => void refresh()}
          >
            <RefreshCwIcon
              data-icon="inline-start"
              className={isFetching ? 'motion-safe:animate-spin' : undefined}
            />
            刷新
          </Button>
        </div>
        {progress.status === 'available' ? (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
              <span className="font-medium">个人进度</span>
              <span className="tabular-nums">
                已解锁 {progress.unlocked}
                {progress.total === null ? ' 项' : ` / ${progress.total}`}
              </span>
            </div>
            {progressPercent !== null ? (
              <Progress
                value={progressPercent}
                aria-label="个人成就解锁进度"
                className={cn(GUIDE_PROGRESS_BAR_CLASS, getGuideProgressColor(progressPercent))}
              />
            ) : null}
          </div>
        ) : (
          <div className="text-sm tabular-nums">共 {items.length} 项成就</div>
        )}
        {isError ? (
          <p role="status" className="text-muted-foreground text-sm">
            刷新失败，当前显示上次加载的结果。
          </p>
        ) : null}
      </div>
      <ul ref={enterCards} aria-label="Steam 成就列表" className={ACHIEVEMENT_GRID_CLASS}>
        {visibleItems.map((achievement) => (
          <SteamAchievementCard key={achievement.id} achievement={achievement} />
        ))}
      </ul>
      {hasMore ? (
        <Button type="button" variant="outline" onClick={loadMore} className="self-center">
          显示更多
        </Button>
      ) : null}
    </section>
  )
}
