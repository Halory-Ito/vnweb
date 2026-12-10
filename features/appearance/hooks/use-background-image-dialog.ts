import { useMutation } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useState } from 'react'
import { toast } from 'sonner'

import { uploadBackgroundImageApi } from '../background-api'

import type { BackgroundUploadTarget } from '@/lib/settings/background-settings'

type BackgroundImageSelection = { file: File; name: string } | { url: string }

export function useBackgroundImageDialog(
  target: BackgroundUploadTarget,
  onSave: (url: string) => Promise<void>,
) {
  const [open, setOpen] = useState(false)
  const [source, setSource] = useState('upload')
  const save = useMutation({
    mutationFn: async (selection: BackgroundImageSelection) => {
      const url =
        'url' in selection
          ? selection.url
          : await uploadBackgroundImageApi(target, selection.file, selection.name)
      if (!url) throw new Error('未获取到背景图片路径')
      await onSave(url)
    },
    onSuccess: () => {
      setOpen(false)
      toast.success('背景图片已保存')
    },
    onError: (error) => {
      const message = isAxiosError<{ error?: string }>(error)
        ? error.response?.data?.error
        : error.message
      toast.error(message || '保存背景图片失败')
    },
  })

  function changeOpen(nextOpen: boolean) {
    if (save.isPending) return
    if (nextOpen) setSource('upload')
    setOpen(nextOpen)
  }

  return {
    open,
    changeOpen,
    source,
    setSource,
    isSaving: save.isPending,
    save: save.mutate,
  }
}
