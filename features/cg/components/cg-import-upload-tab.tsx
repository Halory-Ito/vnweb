'use client'

import { Loader2Icon, Trash2Icon, UploadIcon, XIcon } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

import type { CgImportController } from '@/features/cg/hooks/use-cg-import'

export function CgImportUploadTab({ imp }: { imp: CgImportController }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    if (!imp.isBusy && event.dataTransfer.files.length > 0) {
      imp.addFiles(event.dataTransfer.files)
    }
  }

  const progressPercent =
    imp.uploadProgress && imp.uploadProgress.total > 0
      ? Math.round((imp.uploadProgress.done / imp.uploadProgress.total) * 100)
      : 0

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => {
          if (event.target.files?.length) {
            imp.addFiles(event.target.files)
            event.target.value = ''
          }
        }}
      />

      <div
        role="button"
        tabIndex={0}
        onClick={() => !imp.isBusy && inputRef.current?.click()}
        onKeyDown={(event) => {
          if ((event.key === 'Enter' || event.key === ' ') && !imp.isBusy) {
            event.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(event) => {
          event.preventDefault()
          if (!imp.isBusy) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors',
          dragging ? 'border-primary bg-primary/5' : 'hover:border-primary/50 bg-muted/20',
          imp.isBusy && 'pointer-events-none opacity-60',
        )}
      >
        <UploadIcon className="text-muted-foreground size-7" />
        <p className="text-sm font-medium">点击或拖拽多张图片到此处</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cg-upload-source">来源</Label>
        <Input
          id="cg-upload-source"
          disabled={imp.isBusy}
          value={imp.uploadSource}
          onChange={(event) => imp.setUploadSource(event.target.value)}
          placeholder="例如：本地上传 / 游戏解包"
        />
      </div>

      {imp.pendingFiles.length > 0 ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground tabular-nums">
              已选择 {imp.pendingFiles.length} 张图片
            </span>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={imp.isBusy}
              onClick={imp.clearPendingFiles}
            >
              <Trash2Icon className="size-3.5" /> 清空队列
            </Button>
          </div>
          <div className="grid max-h-56 grid-cols-2 gap-2.5 overflow-y-auto rounded-lg border p-2 sm:grid-cols-4">
            {imp.pendingFiles.map((item) => (
              <div
                key={item.id}
                className="bg-muted/25 relative aspect-video overflow-hidden rounded-md border"
              >
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="h-full w-full object-cover"
                />
                <Button
                  type="button"
                  size="icon-xs"
                  variant="outline"
                  aria-label={`移除 ${item.file.name}`}
                  disabled={imp.isBusy}
                  onClick={() => imp.removePendingFile(item.id)}
                  className="bg-background/90 absolute top-1 right-1 size-5 rounded-full"
                >
                  <XIcon className="size-3" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {imp.uploadProgress ? (
        <div className="space-y-1.5">
          <div className="text-muted-foreground flex justify-between text-xs tabular-nums">
            <span>正在上传...</span>
            <span>
              {imp.uploadProgress.done}/{imp.uploadProgress.total} ({progressPercent}%)
            </span>
          </div>
          <Progress value={progressPercent} />
        </div>
      ) : null}

      <div className="flex items-center justify-end gap-2 border-t pt-3">
        <Button type="button" variant="outline" disabled={imp.isBusy} onClick={imp.handleClose}>
          取消
        </Button>
        <Button
          type="button"
          disabled={imp.isBusy || !imp.hasGame || imp.pendingFiles.length === 0}
          onClick={() => void imp.submitUpload()}
        >
          {imp.isUploading ? (
            <>
              <Loader2Icon className="animate-spin" />
              上传中...
            </>
          ) : (
            `开始上传 (${imp.pendingFiles.length})`
          )}
        </Button>
      </div>
    </div>
  )
}
