'use client'

import { ExternalLinkIcon, PencilIcon, PlayIcon, Trash2Icon } from 'lucide-react'

import { getPlayableUrl } from '../hooks/use-pv-playback'
import { formatPvDuration, getPvCategoryName, getPvSource, PV_FILTERS } from '../lib/pv-library'
import { PvCover } from './pv-cover'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

import type { PvCategoryFilter } from '../lib/pv-library'
import type { PvItem } from '../types'

type PvGridCardProps = {
  item: PvItem
  activeCategory: PvCategoryFilter
  onSelect: (item: PvItem) => void
  onEdit: (item: PvItem) => void
  onDelete: (item: PvItem) => void
}

export function PvGridCard({ item, activeCategory, onSelect, onEdit, onDelete }: PvGridCardProps) {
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
  const externalUrl = getPlayableUrl(item.url)
  const gameTitle = item.gameNameCn || item.gameName

  return (
    <Card
      variant="outline"
      className="group hover:border-primary/60 relative flex h-full flex-col gap-0 overflow-hidden p-0 transition-[translate,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <button
        type="button"
        aria-label={`播放 ${item.name}`}
        aria-haspopup="dialog"
        onClick={() => onSelect(item)}
        className="focus-visible:ring-ring absolute inset-0 z-10 size-full cursor-pointer rounded-xl focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
      />

      {/* 16:9 视频封面 */}
      <div className="relative aspect-video overflow-hidden">
        <PvCover item={item} zoomOnGroupHover className="size-full" />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/55 via-transparent to-black/15 opacity-80 transition-opacity duration-300 group-hover:opacity-100"
        />

        {/* 悬停居中播放标识 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-250 group-hover:opacity-100"
        >
          <span className="flex size-10 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-xs">
            <PlayIcon className="ml-0.5 size-4 fill-current" />
          </span>
        </div>

        {/* 左上角来源标签 */}
        {sourceLabel !== '未知来源' && (
          <span className="pointer-events-none absolute top-2 left-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-xs">
            {sourceLabel}
          </span>
        )}

        {/* 右上角悬浮快捷操作 */}
        <div className="absolute top-2 right-2 z-20 flex translate-y-1 items-center gap-0.5 rounded-full border border-white/20 bg-black/60 px-1 py-0.5 text-white opacity-0 backdrop-blur-xs transition-[opacity,translate] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-hover:opacity-100 focus-within:translate-y-0 focus-within:opacity-100 motion-reduce:transition-none pointer-coarse:translate-y-0 pointer-coarse:opacity-100">
          {externalUrl && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  className="rounded-full text-white/85 hover:bg-white/15 hover:text-white"
                  asChild
                >
                  <a href={externalUrl} target="_blank" rel="noreferrer" aria-label="打开原始链接">
                    <ExternalLinkIcon className="size-3.5" />
                  </a>
                </Button>
              </TooltipTrigger>
              <TooltipContent>打开原始链接</TooltipContent>
            </Tooltip>
          )}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                className="rounded-full text-white/85 hover:bg-white/15 hover:text-white"
                onClick={() => onEdit(item)}
                aria-label="编辑 PV"
              >
                <PencilIcon className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>编辑</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                className="rounded-full text-rose-300 hover:bg-rose-500/20 hover:text-rose-200"
                onClick={() => onDelete(item)}
                aria-label="删除 PV"
              >
                <Trash2Icon className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>删除</TooltipContent>
          </Tooltip>
        </div>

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
