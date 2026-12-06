'use client'

import { Loader2Icon, UploadIcon } from 'lucide-react'
import { useRef } from 'react'

import { Button } from '@/components/ui/button'
import { FormControl, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'

import type { SongFormValues } from '../hooks/use-song-form'
import type { ControllerRenderProps } from 'react-hook-form'

type SongAudioFieldProps = {
  field: ControllerRenderProps<SongFormValues, 'url'>
  disabled: boolean
  isUploading: boolean
  onSelectFile: (file: File | null | undefined) => void
}

export function SongAudioField({
  field,
  disabled,
  isUploading,
  onSelectFile,
}: SongAudioFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <FormItem>
      <FormLabel>
        音频源 <span className="text-destructive">*</span>
      </FormLabel>
      <FormControl>
        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <Input
            className="min-w-0 flex-1"
            placeholder="输入音频 URL 或上传本地歌曲"
            disabled={disabled}
            {...field}
          />
          <input
            ref={inputRef}
            type="file"
            accept=".mp3,.flac,.wav,.ogg,.m4a,.aac,.opus,audio/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              onSelectFile(file)
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="shrink-0"
          >
            {isUploading ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <UploadIcon className="size-4" />
            )}
            上传本地音频
          </Button>
        </div>
      </FormControl>
      <FormMessage />
    </FormItem>
  )
}
