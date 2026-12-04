import { TrophyIcon } from 'lucide-react'

import { SpoilerText } from '@/components/spoiler-blur'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

import type { GameSteamAchievement } from '@/types/game-achievement'

const percentageFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
const dateTimeFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' })

export function SteamAchievementCard({ achievement }: { achievement: GameSteamAchievement }) {
  const { title, description, iconUrl, hidden, unlocked, unlockedAt, globalUnlockRate } =
    achievement
  const rate =
    globalUnlockRate === null
      ? '暂无数据'
      : globalUnlockRate > 0 && globalUnlockRate < 0.01
        ? '<0.01%'
        : `${percentageFormat.format(globalUnlockRate)}%`

  return (
    <li className="dark:border-input dark:bg-input/20 flex min-w-0 flex-col gap-3 rounded-xl border p-3 sm:p-4">
      <div className="flex min-w-0 items-start gap-3">
        <span
          role="img"
          aria-label={unlocked === null ? '解锁状态未知' : unlocked ? '已解锁' : '未解锁'}
          className="bg-muted text-muted-foreground relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-md"
        >
          <TrophyIcon aria-hidden="true" className="size-5" />
          {iconUrl ? (
            <img
              key={iconUrl}
              src={iconUrl}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className={cn(
                'absolute inset-0 size-full object-cover',
                unlocked === false && 'grayscale',
              )}
              onError={(event) => {
                event.currentTarget.hidden = true
              }}
            />
          ) : null}
        </span>
        <SpoilerText
          enabled={hidden && unlocked !== true}
          className="flex min-w-0 flex-1 flex-col gap-1 wrap-anywhere"
        >
          <h3 className="text-sm font-semibold">{title}</h3>
          {description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
        </SpoilerText>
      </div>
      <div className="mt-auto flex flex-col gap-1.5">
        {unlockedAt !== null ? (
          <time
            dateTime={new Date(unlockedAt * 1000).toISOString()}
            className="text-muted-foreground text-xs"
          >
            {dateTimeFormat.format(unlockedAt * 1000)}
          </time>
        ) : null}
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="text-muted-foreground">全体玩家解锁率</span>
          <span className="font-medium tabular-nums">{rate}</span>
        </div>
        {globalUnlockRate !== null ? (
          <Progress
            value={globalUnlockRate}
            aria-label={`${title}的全体玩家解锁率`}
            className="h-1.5"
          />
        ) : null}
      </div>
    </li>
  )
}
