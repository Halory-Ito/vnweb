import dayjs from 'dayjs'
import { memo } from 'react'

import { RecordActivityEvent } from './record-activity-event'
import { getStatusColor, type StatusColorSettings } from '@/lib/settings/status-settings'
import { cn } from '@/lib/utils'

import type { RecordActivityDay } from '../lib/record-activity'
import type { RecordActivity } from '@/types'

const weekdayFormatter = new Intl.DateTimeFormat('zh-CN', { weekday: 'short' })

type RecordTimelineDayProps = RecordActivityDay & {
  games: RecordActivity['games']
  horizontal: boolean
  isLast: boolean
  showCovers: boolean
  statusColors: StatusColorSettings
}

export const RecordTimelineDay = memo(function RecordTimelineDay({
  date,
  events,
  games,
  horizontal,
  isLast,
  showCovers,
  statusColors,
}: RecordTimelineDayProps) {
  const day = dayjs(date)
  let playRow = 0
  let activityRow = 0

  return (
    <li
      data-activity-date={date}
      className={cn(
        'relative min-w-0',
        horizontal
          ? 'flex min-h-0 w-[min(18rem,calc(100vw-5rem))] shrink-0 flex-col pr-3 pb-3 sm:pr-4'
          : 'pb-5 pl-7 last:pb-1 @min-[960px]/timeline:pl-0',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'bg-primary/35 absolute',
          horizontal
            ? cn('top-9 left-0 h-px', isLast ? 'right-3 sm:right-4' : 'right-0')
            : cn('top-3 bottom-0 left-[4px] w-px @min-[960px]/timeline:hidden', isLast && 'hidden'),
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          'bg-primary ring-primary/20 absolute left-0 size-[9px] rounded-full ring-2',
          horizontal
            ? 'top-8'
            : 'top-2 @min-[960px]/timeline:top-8 @min-[960px]/timeline:left-1/2 @min-[960px]/timeline:-translate-x-1/2',
        )}
      />
      <h2
        className={cn(
          'flex items-baseline text-sm leading-6 font-semibold',
          horizontal
            ? 'mb-6 shrink-0'
            : 'mb-2 @min-[960px]/timeline:mb-6 @min-[960px]/timeline:justify-center',
        )}
      >
        <span
          className={cn(
            'relative flex flex-wrap items-baseline gap-x-2',
            !horizontal &&
              '@min-[960px]/timeline:bg-card @min-[960px]/timeline:rounded-md @min-[960px]/timeline:px-2',
          )}
        >
          <time dateTime={date}>{day.format('YYYY 年 M 月 D 日')}</time>
          <span className="text-muted-foreground text-xs font-normal">
            {weekdayFormatter.format(day.toDate())}
          </span>
        </span>
      </h2>
      <ol
        data-activity-events=""
        className={cn(
          'space-y-2',
          horizontal
            ? 'min-h-0 overflow-y-auto overscroll-y-contain'
            : '@min-[960px]/timeline:grid @min-[960px]/timeline:grid-cols-[minmax(0,1fr)_2.5rem_minmax(0,1fr)] @min-[960px]/timeline:gap-y-2 @min-[960px]/timeline:space-y-0',
        )}
      >
        {events.map((event) => {
          const game = games[event.gameId]
          const status =
            event.kind === 'status'
              ? event.status
              : event.kind === 'session'
                ? game?.status
                : undefined
          const statusColor =
            typeof status === 'number' ? getStatusColor(statusColors, status) : undefined
          let sideRow: number | undefined
          if (!horizontal) sideRow = event.kind === 'session' ? ++playRow : ++activityRow

          return (
            <RecordActivityEvent
              key={`${event.kind}-${event.id}`}
              event={event}
              date={date}
              title={game?.title ?? `游戏 ${event.gameId}`}
              cover={showCovers ? game?.cover : undefined}
              statusColor={statusColor}
              sideRow={sideRow}
            />
          )
        })}
      </ol>
    </li>
  )
})
