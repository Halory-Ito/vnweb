import dayjs from 'dayjs'
import { ArrowRightIcon, Clock3Icon, LibraryBigIcon, TrophyIcon } from 'lucide-react'
import Link from 'next/link'

import { Badge } from '@/components/ui/badge'
import { buildGameImagePreviewUrl } from '@/lib/game-image-preview'
import { getGamePlayStatusLabel } from '@/lib/game-status'
import { cn } from '@/lib/utils'

import type { RecordActivityEvent as ActivityEvent } from '../lib/record-activity'
import type { CSSProperties } from 'react'

const formatTime = (timestamp: number) => dayjs(timestamp).format('HH:mm')

function formatDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainder = seconds % 60
  return [
    hours && `${hours} 小时`,
    minutes && `${minutes} 分钟`,
    (remainder || !seconds) && `${remainder} 秒`,
  ]
    .filter(Boolean)
    .join(' ')
}

function SessionTime({
  event,
  date,
}: {
  event: Extract<ActivityEvent, { kind: 'session' }>
  date: string
}) {
  const { startTime, endTime, crossesMidnight } = event
  if (startTime === null) return null

  return (
    <span className="text-muted-foreground flex min-w-0 flex-wrap items-center gap-x-2 tabular-nums">
      <time dateTime={new Date(startTime).toISOString()}>{formatTime(startTime)}</time>
      {endTime === null ? (
        <span>记录时间</span>
      ) : (
        <>
          <span aria-hidden="true">–</span>
          <time dateTime={new Date(endTime).toISOString()}>
            {dayjs(endTime).format('YYYY-MM-DD') === date ? formatTime(endTime) : '24:00'}
          </time>
        </>
      )}
      {crossesMidnight ? <span>跨日</span> : null}
    </span>
  )
}

export function RecordActivityEvent({
  event,
  title,
  date,
  cover,
  statusColor,
  sideRow,
}: {
  event: ActivityEvent
  title: string
  date: string
  cover?: string
  statusColor?: string
  sideRow?: number
}) {
  const activity = event.kind !== 'session'
  const completed = event.kind === 'status' && (event.status === 3 || event.status === 4)
  const previousName =
    event.kind === 'status' && event.previousStatus !== null
      ? event.previousName || getGamePlayStatusLabel(event.previousStatus)
      : undefined
  const statusName =
    event.kind === 'status'
      ? event.statusName ||
        (completed && !previousName ? '已通关' : getGamePlayStatusLabel(event.status))
      : undefined
  const coverUrl = cover ? buildGameImagePreviewUrl(cover) : ''
  const EventIcon =
    event.kind === 'added'
      ? LibraryBigIcon
      : completed
        ? TrophyIcon
        : activity
          ? ArrowRightIcon
          : Clock3Icon
  const icon = (
    <EventIcon
      aria-hidden="true"
      className={cn('size-4', activity ? 'text-primary' : 'text-muted-foreground')}
    />
  )
  const tint = statusColor ? `color-mix(in srgb, ${statusColor} 18%, transparent)` : undefined
  const style = {
    backgroundImage: tint ? `linear-gradient(${tint}, ${tint})` : undefined,
    '--timeline-event-row': sideRow,
  } as CSSProperties

  return (
    <li
      data-activity-game-id={event.gameId}
      className={cn(
        'bg-card/75 grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-1 rounded-md border p-2.5 text-sm sm:p-3',
        sideRow &&
          '@min-[960px]/timeline:[grid-row-start:var(--timeline-event-row)] @min-[960px]/timeline:self-start',
        sideRow &&
          (activity ? '@min-[960px]/timeline:col-start-3' : '@min-[960px]/timeline:col-start-1'),
      )}
      style={style}
    >
      {coverUrl ? (
        <div className="bg-muted/70 relative row-span-2 grid h-12 w-9 place-items-center self-center overflow-hidden rounded-sm">
          {icon}
          <img
            key={coverUrl}
            src={coverUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
            onError={({ currentTarget }) => {
              currentTarget.hidden = true
            }}
          />
        </div>
      ) : (
        <span className="mt-0.5">{icon}</span>
      )}
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <Link
          prefetch={false}
          href={`/game/info/${event.gameId}`}
          className="hover:text-primary focus-visible:ring-ring rounded-sm font-medium wrap-anywhere underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none"
        >
          {title}
        </Link>
        {activity ? (
          <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
            {previousName ? (
              <>
                <span className="text-muted-foreground wrap-anywhere">{previousName}</span>
                <ArrowRightIcon
                  aria-label="变更为"
                  className="text-muted-foreground size-3 shrink-0"
                />
              </>
            ) : null}
            <Badge
              variant="outline"
              className="text-foreground h-auto max-w-full wrap-anywhere whitespace-normal"
            >
              {event.kind === 'added' ? '已加入游戏库' : statusName}
            </Badge>
          </span>
        ) : null}
      </div>
      {event.kind === 'status' || (event.kind === 'added' && event.timeKnown) ? (
        <time
          className="text-muted-foreground col-start-2 text-xs tabular-nums"
          dateTime={new Date(event.timestamp).toISOString()}
        >
          {formatTime(event.timestamp)}
        </time>
      ) : event.kind === 'session' ? (
        <div className="col-start-2 flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
          <SessionTime event={event} date={date} />
          {event.seconds !== null ? (
            <span className="text-foreground font-medium tabular-nums">
              {event.wholeSessionDuration ? '本次共 ' : null}
              {formatDuration(event.seconds)}
            </span>
          ) : null}
        </div>
      ) : null}
    </li>
  )
}
