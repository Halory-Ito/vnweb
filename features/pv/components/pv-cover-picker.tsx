import { useEffect, useRef, useState } from 'react'

import { PvCoverOptions } from './pv-cover-options'
import { Button } from '@/components/ui/button'

import type { PvFormState } from '../types'

function usePreviewFile(file?: File) {
  const [preview, setPreview] = useState('')
  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  return file ? preview : ''
}

export function PvCoverPicker({
  form,
  onChange,
}: {
  form: PvFormState
  onChange: (cover: string, file?: File) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const { cover, videoCover } = form.metadata
  const preview = usePreviewFile(form.coverFile) || cover
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium">封面</span>
      {preview && (
        <img
          src={preview}
          referrerPolicy="no-referrer"
          alt="PV 封面"
          className="aspect-video w-20 rounded-md object-cover"
        />
      )}
      <input
        ref={input}
        type="file"
        hidden
        accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onChange('', file)
          event.target.value = ''
        }}
      />
      <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
        选择图片
      </Button>
      <PvCoverOptions url={form.url} original={videoCover} selected={preview} onSelect={onChange} />
      {preview && (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange('')}>
          使用游戏图
        </Button>
      )}
    </div>
  )
}
