'use client'

import { FileTextIcon, Loader2Icon, Trash2Icon, UploadIcon, XIcon } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'

import { useOstLocalUpload } from '../hooks/use-ost-local-upload'
import { OST_AUDIO_FILE_ACCEPT } from '../lib/local-audio-files'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

import type { OstSongInput } from '@/types'

type OstLocalAudioDialogProps = {
  open: boolean
  isSubmitting?: boolean
  onOpenChange: (open: boolean) => void
  onUploaded: (songs: OstSongInput[]) => Promise<void>
}

export function OstLocalAudioDialog({
  open,
  isSubmitting = false,
  onOpenChange,
  onUploaded,
}: OstLocalAudioDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const upload = useOstLocalUpload(open, onUploaded)
  const isBusy = isSubmitting || upload.isUploading

  const progressPercent =
    upload.progress && upload.progress.total > 0
      ? Math.round((upload.progress.done / upload.progress.total) * 100)
      : 0

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    if (!isBusy && event.dataTransfer.files.length > 0) {
      void upload.addFiles(event.dataTransfer.files)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isBusy && onOpenChange(next)}>
      <DialogContent
        className="flex max-h-[85dvh] flex-col gap-4 overflow-hidden p-4 sm:max-w-xl sm:p-6"
        aria-describedby={undefined}
      >
        <DialogHeader className="pr-8 text-left">
          <DialogTitle>上传本地歌曲</DialogTitle>
        </DialogHeader>

        <input
          ref={inputRef}
          type="file"
          accept={OST_AUDIO_FILE_ACCEPT}
          multiple
          className="hidden"
          onChange={(event) => {
            if (event.target.files?.length) {
              void upload.addFiles(event.target.files)
              event.target.value = ''
            }
          }}
        />

        <div
          role="button"
          tabIndex={0}
          onClick={() => !isBusy && inputRef.current?.click()}
          onKeyDown={(event) => {
            if ((event.key === 'Enter' || event.key === ' ') && !isBusy) {
              event.preventDefault()
              inputRef.current?.click()
            }
          }}
          onDragOver={(event) => {
            event.preventDefault()
            if (!isBusy) setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors',
            dragging ? 'border-primary bg-primary/5' : 'hover:border-primary/50 bg-muted/20',
            isBusy && 'pointer-events-none opacity-60',
          )}
        >
          <UploadIcon className="text-muted-foreground size-7" />
          <p className="text-sm font-medium">点击或拖拽本地音频文件到此处</p>
        </div>

        {upload.drafts.length > 0 ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground tabular-nums">
                待上传 {upload.drafts.length} 首
              </span>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                disabled={isBusy}
                onClick={upload.clearDrafts}
              >
                <Trash2Icon className="size-3.5" />
                清空
              </Button>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain rounded-xl border p-2">
              {upload.drafts.map((item) => (
                <div key={item.id} className="flex items-center gap-2">
                  <Input
                    value={item.name}
                    disabled={isBusy}
                    onChange={(event) => upload.updateName(item.id, event.target.value)}
                    placeholder="歌曲名称"
                    className="h-8 min-w-0 flex-1 text-sm"
                  />
                  {item.mediaType ? (
                    <Badge variant="outline" className="shrink-0 uppercase">
                      {item.mediaType}
                    </Badge>
                  ) : null}
                  {item.lyricsText ? (
                    <Badge variant="outline" className="shrink-0 gap-1">
                      <FileTextIcon className="size-3" />
                      LRC
                    </Badge>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={isBusy}
                    aria-label={`移除 ${item.name}`}
                    onClick={() => upload.removeDraft(item.id)}
                  >
                    <XIcon className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {upload.progress ? (
          <div className="space-y-1.5">
            <div className="text-muted-foreground flex justify-between text-xs tabular-nums">
              <span>正在上传音频...</span>
              <span>
                {upload.progress.done}/{upload.progress.total} ({progressPercent}%)
              </span>
            </div>
            <Progress value={progressPercent} />
          </div>
        ) : null}

        <DialogFooter className="flex-row justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={isBusy}
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          <Button
            type="button"
            disabled={isBusy || upload.drafts.length === 0}
            onClick={() => void upload.submit()}
          >
            {isBusy ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                上传中...
              </>
            ) : (
              `确认上传（${upload.drafts.length}）`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
