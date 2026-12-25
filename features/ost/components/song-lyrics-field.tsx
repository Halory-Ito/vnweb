'use client'

import { FileTextIcon } from 'lucide-react'
import { useRef } from 'react'

import { Button } from '@/components/ui/button'
import { FormControl, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Textarea } from '@/components/ui/textarea'

import type { SongFormValues } from '../hooks/use-song-form'
import type { ControllerRenderProps } from 'react-hook-form'

type SongLyricsFieldProps = {
  field: ControllerRenderProps<SongFormValues, 'lyricsText'>
  disabled: boolean
  onSelectFile: (file: File | null | undefined) => void
}

export function SongLyricsField({ field, disabled, onSelectFile }: SongLyricsFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <FormItem>
      <div className="flex items-center justify-between gap-2">
        <FormLabel>歌词文本</FormLabel>
        <input
          ref={inputRef}
          type="file"
          accept=".lrc,.txt,text/plain"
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
          size="xs"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          <FileTextIcon className="size-3.5" />
          导入 .lrc
        </Button>
      </div>
      <FormControl>
        <Textarea
          className="min-h-24 resize-y"
          placeholder="粘贴 LRC 或纯文本歌词（可选）"
          disabled={disabled}
          {...field}
        />
      </FormControl>
      <FormMessage />
    </FormItem>
  )
}
