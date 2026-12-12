'use client'

import { ListMusicIcon, Trash2Icon, UploadIcon } from 'lucide-react'
import { useRef } from 'react'

import { OST_AUDIO_FILE_ACCEPT } from '../lib/local-audio-files'
import { OstAlbumFields } from './ost-album-fields'
import { OstCustomTrackRow } from './ost-custom-track-row'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/ui/spinner'

import type { CustomOstTrackDraft } from '../hooks/use-ost-custom-tracks'

type OstCustomFormProps = {
  name: string
  cover: string
  tracks: CustomOstTrackDraft[]
  uploadProgress: { done: number; total: number } | null
  disabled: boolean
  onAlbumChange: (patch: Partial<{ name: string; cover: string }>) => void
  onOpenTrackPicker: () => void
  onAddLocalFiles: (files: FileList) => void
  onUpdateTrackName: (id: string, name: string) => void
  onMoveTrack: (index: number, direction: -1 | 1) => void
  onRemoveTrack: (id: string) => void
  onClearTracks: () => void
}

export function OstCustomForm({
  name,
  cover,
  tracks,
  uploadProgress,
  disabled,
  onAlbumChange,
  onOpenTrackPicker,
  onAddLocalFiles,
  onUpdateTrackName,
  onMoveTrack,
  onRemoveTrack,
  onClearTracks,
}: OstCustomFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const progressPercent =
    uploadProgress && uploadProgress.total > 0
      ? Math.round((uploadProgress.done / uploadProgress.total) * 100)
      : 0

  return (
    <div className="space-y-4">
      <OstAlbumFields
        id="ost-custom"
        name={name}
        cover={cover}
        disabled={disabled}
        onChange={onAlbumChange}
      />

      <div className="space-y-2.5 border-t pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label>收录曲目（{tracks.length}）</Label>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={onOpenTrackPicker}
            >
              <ListMusicIcon className="size-3.5" />
              从其他 OST 选择
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept={OST_AUDIO_FILE_ACCEPT}
              multiple
              className="hidden"
              onChange={(event) => {
                if (event.target.files?.length) {
                  onAddLocalFiles(event.target.files)
                  event.target.value = ''
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadIcon className="size-3.5" />
              添加本地歌曲
            </Button>
            {tracks.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={onClearTracks}
              >
                <Trash2Icon className="size-3.5" />
                清空
              </Button>
            ) : null}
          </div>
        </div>

        {tracks.length > 0 ? (
          <div className="max-h-56 space-y-2 overflow-y-auto overscroll-contain rounded-xl border p-2">
            {tracks.map((track, index) => (
              <OstCustomTrackRow
                key={track.id}
                track={track}
                index={index}
                total={tracks.length}
                disabled={disabled}
                onUpdateName={onUpdateTrackName}
                onMove={onMoveTrack}
                onRemove={onRemoveTrack}
              />
            ))}
          </div>
        ) : (
          <div className="text-muted-foreground rounded-xl border border-dashed py-6 text-center text-xs">
            可从其他 OST 挑选曲目或添加本地音频，也可先创建空白自定义 OST
          </div>
        )}

        {uploadProgress ? (
          <div className="space-y-1.5">
            <div className="text-muted-foreground flex justify-between text-xs tabular-nums">
              <Spinner aria-label="上传中" />
              <span>
                {uploadProgress.done}/{uploadProgress.total} ({progressPercent}%)
              </span>
            </div>
            <Progress value={progressPercent} />
          </div>
        ) : null}
      </div>
    </div>
  )
}
