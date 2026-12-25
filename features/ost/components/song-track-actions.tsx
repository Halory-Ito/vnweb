'use client'

import { DownloadIcon, ExternalLinkIcon, FileTextIcon, PencilIcon, Trash2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

import type { OstSongItem } from '@/types'
import type { ReactNode } from 'react'

function TrackAction({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function SongTrackActions({
  item,
  showLyricAction,
  onPreviewLyric,
  onDownload,
  onEdit,
  onDelete,
}: {
  item: OstSongItem
  showLyricAction: boolean
  onPreviewLyric?: (item: OstSongItem) => void
  onDownload?: (item: OstSongItem) => void
  onEdit?: (item: OstSongItem) => void
  onDelete?: (item: OstSongItem) => void
}) {
  return (
    <div className="flex shrink-0 items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
      {showLyricAction && onPreviewLyric ? (
        <TrackAction label="查看歌词">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="rounded-full"
            onClick={() => onPreviewLyric(item)}
            aria-label="查看歌词"
          >
            <FileTextIcon className="size-3.5" />
          </Button>
        </TrackAction>
      ) : null}

      {item.url && onDownload ? (
        <TrackAction label="下载歌曲">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="rounded-full"
            onClick={() => onDownload(item)}
            aria-label="下载歌曲"
          >
            <DownloadIcon className="size-3.5" />
          </Button>
        </TrackAction>
      ) : null}

      {item.url ? (
        <TrackAction label="音频源链接">
          <Button type="button" variant="ghost" size="icon-xs" className="rounded-full" asChild>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="打开音频源链接"
            >
              <ExternalLinkIcon className="size-3.5" />
            </a>
          </Button>
        </TrackAction>
      ) : null}

      {onEdit ? (
        <TrackAction label="编辑">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="rounded-full"
            onClick={() => onEdit(item)}
            aria-label="编辑曲目"
          >
            <PencilIcon className="size-3.5" />
          </Button>
        </TrackAction>
      ) : null}

      {onDelete ? (
        <TrackAction label="删除">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="text-destructive hover:text-destructive rounded-full"
            onClick={() => onDelete(item)}
            aria-label="删除曲目"
          >
            <Trash2Icon className="size-3.5" />
          </Button>
        </TrackAction>
      ) : null}
    </div>
  )
}
