'use client'

import { PlayIcon } from 'lucide-react'

import { formatPvDuration, getPvCategoryName, getPvSource, PV_FILTERS } from '../lib/pv-library'
import { PvCover } from './pv-cover'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'

import type { PvCategoryFilter } from '../lib/pv-library'
import type { PvItem } from '../types'

type PvGridCardProps = {
  item: PvItem
  activeCategory: PvCategoryFilter
  onSelect: (item: PvItem) => void
}

export function PvGridCard({ item, activeCategory, onSelect }: PvGridCardProps) {
  const categoryName = getPvCategoryName(item.metadata?.category)
  const showCategory = Boolean(categoryName) && activeCategory === null
  const tags = [
    ...(showCategory ? [categoryName] : []),
    ...PV_FILTERS.flatMap(({ key }) => {
      const value = item.metadata?.[key]
      return value ? [value] : []
    }),
  ].slice(0, 3)
  const duration = item.metadata?.duration
  const sourceLabel = getPvSource(item.url)
  const gameTitle = item.gameNameCn || item.gameName

  return (
    <Card
      variant="outline"
      className="group hover:border-primary/60 relative flex h-full flex-col gap-0 overflow-hidden p-0 transition-colors duration-250 motion-reduce:transition-none"
    >
      <button
        type="button"
        aria-label={`播放 ${item.name}`}
        aria-haspopup="dialog"
        onClick={() => onSelect(item)}
        className="focus-visible:ring-ring absolute inset-0 z-10 size-full cursor-pointer rounded-xl focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
      />

      {/* 16:9 视频封面 */}
      <div className="relative isolate aspect-video overflow-hidden">
        <PvCover item={item} className="size-full" />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/55 via-transparent to-black/15 opacity-80"
        />

        {/* 悬停居中播放标识 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 motion-reduce:transition-none"
        >
          <span className="flex size-10 scale-75 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-xs transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-100 group-has-[:focus-visible]:scale-100 motion-reduce:transition-none">
            <PlayIcon className="ml-0.5 size-4 fill-current" />
          </span>
        </div>

        {/* 左上角来源标签 */}
        {sourceLabel !== '未知来源' && (
          <span className="pointer-events-none absolute top-2 left-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-xs">
            {sourceLabel}
          </span>
        )}

        {/* 右下角时长角标 */}
        {duration ? (
          <span className="pointer-events-none absolute right-2 bottom-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-medium text-white tabular-nums">
            {formatPvDuration(duration)}
          </span>
        ) : null}
      </div>

      {/* 底部信息区 */}
      <div className="flex flex-1 flex-col justify-between gap-2 p-3">
        <div className="min-w-0 space-y-1">
          <h2 className="truncate text-sm leading-snug font-semibold" title={item.name}>
            {item.name}
          </h2>
          {gameTitle && (
            <p className="text-muted-foreground truncate text-xs" title={gameTitle}>
              {gameTitle}
            </p>
          )}
        </div>

        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            {tags.map((tag) => (
              <Badge
                key={tag}
                variant="outline"
                className="max-w-28 truncate px-1.5 py-0 text-[10px] font-normal"
              >
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </Card>
  )
}
