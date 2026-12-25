import { CalendarDaysIcon, Clock3Icon } from 'lucide-react'
import { memo } from 'react'

import { cn } from '@/lib/utils'

function formatLastRunDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export default memo(function GameCardPlayInfo({
  playTime,
  lastRunAt,
  selectionMode,
}: {
  playTime: number
  lastRunAt: string
  selectionMode: boolean
}) {
  const hours = Math.max(0, Number(playTime) || 0) / 3600
  const rowClass = 'flex items-center gap-1.5 rounded-md px-2 py-1 max-md:bg-black/60'

  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-x-2 bottom-2 space-y-1 md:inset-x-3 md:bottom-3 md:space-y-1.5 md:opacity-0 motion-safe:transition-opacity motion-safe:duration-300',
        selectionMode ? 'md:hidden' : 'md:group-hover:opacity-100',
      )}
    >
      <div className={rowClass}>
        <Clock3Icon className="size-3 text-white/80" />
        <span className="text-xs font-medium text-white">{hours.toFixed(1)}h</span>
      </div>
      <div className={rowClass}>
        <CalendarDaysIcon className="size-3 text-white/80 max-md:shrink-0" />
        <span className="text-xs text-white/90 max-md:break-all">
          {formatLastRunDate(lastRunAt)}
        </span>
      </div>
    </div>
  )
})
