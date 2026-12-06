'use client'

import { ArrowDownIcon, ArrowUpIcon, FileAudioIcon, FileTextIcon, XIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import type { CustomOstTrackDraft } from '../hooks/use-ost-custom-tracks'

type OstCustomTrackRowProps = {
  track: CustomOstTrackDraft
  index: number
  total: number
  disabled: boolean
  onUpdateName: (id: string, name: string) => void
  onMove: (index: number, direction: -1 | 1) => void
  onRemove: (id: string) => void
}

export function OstCustomTrackRow({
  track,
  index,
  total,
  disabled,
  onUpdateName,
  onMove,
  onRemove,
}: OstCustomTrackRowProps) {
  return (
    <div className="flex items-center gap-1.5">
      <Input
        value={track.name}
        disabled={disabled}
        onChange={(event) => onUpdateName(track.id, event.target.value)}
        placeholder="歌曲名称"
        className="h-8 min-w-0 flex-1 text-sm"
      />
      {track.kind === 'local' ? (
        <Badge variant="outline" className="shrink-0 gap-1">
          <FileAudioIcon className="size-3" />
          本地
        </Badge>
      ) : (
        <Badge
          variant="outline"
          className="max-w-32 shrink-0 truncate"
          title={track.sourceAlbumName}
        >
          {track.sourceAlbumName}
        </Badge>
      )}
      {track.lyricsText ? (
        <Badge variant="outline" className="shrink-0 gap-1">
          <FileTextIcon className="size-3" />
          LRC
        </Badge>
      ) : null}
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        disabled={disabled || index === 0}
        aria-label="上移"
        onClick={() => onMove(index, -1)}
      >
        <ArrowUpIcon className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        disabled={disabled || index === total - 1}
        aria-label="下移"
        onClick={() => onMove(index, 1)}
      >
        <ArrowDownIcon className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        disabled={disabled}
        aria-label={`移除 ${track.name}`}
        onClick={() => onRemove(track.id)}
      >
        <XIcon className="size-3.5" />
      </Button>
    </div>
  )
}
