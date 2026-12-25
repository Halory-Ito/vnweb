'use client'

import { Loader2Icon, PauseIcon, PlayIcon } from 'lucide-react'
import { memo } from 'react'

import { resolveSongLyricsPath } from '../ost-api'
import { SongTrackActions } from './song-track-actions'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

import type { OstSongItem } from '@/types'

type SongTrackRowProps = {
  index: number
  item: OstSongItem
  isActive: boolean
  isPlaying: boolean
  isBuffering: boolean
  onPlay: (item: OstSongItem) => void
  onEdit?: (item: OstSongItem) => void
  onDelete?: (item: OstSongItem) => void
  onPreviewLyric?: (item: OstSongItem) => void
  onDownload?: (item: OstSongItem) => void
}

export const SongTrackRow = memo(function SongTrackRow({
  index,
  item,
  isActive,
  isPlaying,
  isBuffering,
  onPlay,
  onEdit,
  onDelete,
  onPreviewLyric,
  onDownload,
}: SongTrackRowProps) {
  const hasLyric = Boolean(item.lyricsText || resolveSongLyricsPath(item))
  const showLyricAction = hasLyric && Boolean(onPreviewLyric)
  const hasActions =
    showLyricAction ||
    Boolean(item.url) ||
    Boolean(onEdit) ||
    Boolean(onDelete) ||
    Boolean(onDownload)

  return (
    <div
      className={cn(
        'group flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all sm:px-4',
        isActive
          ? 'border-primary/70 bg-primary/5 shadow-xs'
          : 'border-border/60 bg-background/40 hover:border-border hover:bg-muted/35',
      )}
    >
      <button
        type="button"
        onClick={() => onPlay(item)}
        aria-label={isActive && isPlaying ? '暂停' : '播放'}
        className={cn(
          'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border text-xs transition-colors',
          isActive
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-border bg-muted/50 text-muted-foreground group-hover:border-primary/60 group-hover:text-foreground',
        )}
      >
        {isActive && isBuffering ? (
          <Loader2Icon className="size-3.5 animate-spin" />
        ) : isActive && isPlaying ? (
          <PauseIcon className="size-3.5" />
        ) : (
          <>
            <span className="group-hover:hidden">{String(index + 1).padStart(2, '0')}</span>
            <PlayIcon className="hidden size-3.5 group-hover:block" />
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() => onPlay(item)}
        className="min-w-0 flex-1 cursor-pointer text-left"
      >
        <div className="flex items-center gap-2">
          <span className={cn('truncate text-sm font-medium', isActive && 'text-primary')}>
            {item.name}
          </span>
          {item.mediaType ? (
            <Badge
              variant="outline"
              className="shrink-0 rounded-full px-1.5 py-0 text-[10px] uppercase"
            >
              {item.mediaType}
            </Badge>
          ) : null}
        </div>
      </button>

      {hasActions ? (
        <SongTrackActions
          item={item}
          showLyricAction={showLyricAction}
          onPreviewLyric={onPreviewLyric}
          onDownload={onDownload}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ) : null}
    </div>
  )
})
