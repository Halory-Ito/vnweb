import { RefreshCwIcon } from 'lucide-react'
import Link from 'next/link'

import { useGameAchievements } from '../../hooks/use-game-achievements'
import { SteamAchievementCard } from './steam-achievement-card'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import {
  getGuideProgressColor,
  GUIDE_PROGRESS_BAR_CLASS,
} from '@/features/guide/lib/guide-progress'
import { cn } from '@/lib/utils'

const ACHIEVEMENT_GRID_CLASS =
  'grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-3 sm:gap-4'

const PROGRESS_MESSAGES = {
  'missing-key': '配置 Steam API Key 后可读取个人进度',
  'missing-account': '绑定 Steam 账号后可读取个人进度',
  unavailable: 'Steam 暂未返回个人进度，请检查游戏详情的隐私设置。',
}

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
      <Empty showArtwork={false}>
        <EmptyTitle role="alert">加载 Steam 成就失败</EmptyTitle>
        <Button
          type="button"
          variant="outline"
          disabled={isFetching}
          onClick={() => void refresh()}
        >
          重试
        </Button>
      </Empty>
    )
  }
  if (data === null) {
    return (
      <Empty showArtwork={false}>
        <EmptyHeader>
          <EmptyTitle>此游戏尚未绑定 Steam</EmptyTitle>
          <EmptyDescription>
            在游戏属性的外部数据源中添加 Steam AppID 后即可查看成就。
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const { items, detailsStatus, progress, globalRatesAvailable } = data
  const needsSettings = detailsStatus === 'missing-key' || progress.status === 'missing-account'
  const isEmpty = !items.length && (detailsStatus === 'available' || globalRatesAvailable)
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
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
            <span className="font-medium">个人进度</span>
            {progress.status === 'available' ? (
              <span className="tabular-nums">
                已解锁 {progress.unlocked}
                {progress.total === null ? ' 项' : ` / ${progress.total}`}
              </span>
            ) : (
              <span className="text-muted-foreground">{PROGRESS_MESSAGES[progress.status]}</span>
            )}
          </div>
          {progressPercent !== null ? (
            <Progress
              value={progressPercent}
              aria-label="个人成就解锁进度"
              className={cn(GUIDE_PROGRESS_BAR_CLASS, getGuideProgressColor(progressPercent))}
            />
          ) : null}
        </div>
        {isError ? (
          <p role="status" className="text-muted-foreground text-sm">
            刷新失败，当前显示上次加载的结果。
          </p>
        ) : null}
        {detailsStatus === 'unavailable' ? (
          <p role="status" className="text-muted-foreground text-sm">
            Steam 成就详情暂不可用。
          </p>
        ) : null}
        {!globalRatesAvailable && !isEmpty ? (
          <p role="status" className="text-muted-foreground text-sm">
            全体玩家解锁率暂不可用。
          </p>
        ) : null}
        {needsSettings ? (
          <Button asChild variant="outline" size="sm" className="self-start">
            <Link href="/settings/sync">前往平台设置</Link>
          </Button>
        ) : null}
      </div>
      {items.length ? (
        <ul aria-label="Steam 成就列表" className={ACHIEVEMENT_GRID_CLASS}>
          {visibleItems.map((achievement) => (
            <SteamAchievementCard key={achievement.id} achievement={achievement} />
          ))}
        </ul>
      ) : (
        <Empty showArtwork={false}>
          <EmptyTitle>{isEmpty ? '这款游戏暂无 Steam 成就' : '暂时无法获取 Steam 成就'}</EmptyTitle>
        </Empty>
      )}
      {hasMore ? (
        <Button type="button" variant="outline" onClick={loadMore} className="self-center">
          显示更多
        </Button>
      ) : null}
    </section>
  )
}
