'use client'

import { Disc3Icon, Loader2Icon, UploadIcon } from 'lucide-react'
import { useRef, useState } from 'react'

import { useOstCoverUpload } from '../hooks/use-ost-cover-upload'
import { OST_COVER_FILE_ACCEPT } from '../lib/local-audio-files'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type OstCoverFieldProps = {
  id: string
  value: string
  disabled?: boolean
  onChange: (value: string) => void
}

export function OstCoverField({ id, value, disabled = false, onChange }: OstCoverFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const upload = useOstCoverUpload(onChange)
  const isBusy = disabled || upload.isUploading
  const hasPreview = Boolean(value.trim()) && failedSrc !== value

  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id}>封面图片</Label>
      <div className="flex items-center gap-3">
        <div className="bg-muted/40 relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border">
          {hasPreview ? (
            <img
              src={value}
              alt="OST 封面预览"
              onError={() => setFailedSrc(value)}
              className="size-full object-cover"
            />
          ) : (
            <Disc3Icon className="text-muted-foreground/50 size-6" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:flex-nowrap">
          <Input
            id={id}
            value={value}
            disabled={isBusy}
            onChange={(event) => onChange(event.target.value)}
            placeholder="输入封面 URL 或上传本地图片"
            className="min-w-0 flex-1"
          />
          <input
            ref={inputRef}
            type="file"
            accept={OST_COVER_FILE_ACCEPT}
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              upload.handleFileSelected(file)
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
            className="shrink-0"
          >
            {upload.isUploading ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <UploadIcon className="size-4" />
            )}
            上传封面
          </Button>
        </div>
      </div>
    </div>
  )
}
