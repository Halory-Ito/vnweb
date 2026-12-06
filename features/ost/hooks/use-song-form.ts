'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { uploadOstAudioApi } from '@/api'

import type { OstSongItem } from '@/types'

const isValidAudioSource = (value: string) => {
  const trimmed = value.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('/')) {
    return !trimmed.includes('..') && !trimmed.includes('\\')
  }
  return /^https?:\/\//i.test(trimmed) && URL.canParse(trimmed)
}

export const songFormSchema = z.object({
  name: z.string().min(1, '名称不能为空'),
  url: z.string().refine(isValidAudioSource, '请输入有效的音频 URL 或上传本地音频'),
  mediaType: z.string().optional(),
  lyricsText: z.string().optional(),
  lyricsPath: z.string().optional(),
})

export type SongFormValues = z.infer<typeof songFormSchema>

export function useSongForm(open: boolean, editingItem: OstSongItem | null) {
  const form = useForm<SongFormValues>({
    resolver: zodResolver(songFormSchema),
    defaultValues: {
      name: '',
      url: '',
      mediaType: '',
      lyricsText: '',
      lyricsPath: '',
    },
  })

  useEffect(() => {
    if (!open) return
    if (editingItem) {
      form.reset({
        name: editingItem.name,
        url: editingItem.url,
        mediaType: editingItem.mediaType || '',
        lyricsText: editingItem.lyricsText || '',
        lyricsPath: editingItem.lyricsPath || '',
      })
    } else {
      form.reset({
        name: '',
        url: '',
        mediaType: '',
        lyricsText: '',
        lyricsPath: '',
      })
    }
  }, [open, editingItem, form])

  const uploadAudioMutation = useMutation({
    mutationFn: (file: File) => uploadOstAudioApi(file),
    onSuccess: (uploaded) => {
      form.setValue('url', uploaded.url, { shouldValidate: true })
      if (uploaded.mediaType) {
        form.setValue('mediaType', uploaded.mediaType)
      }
      if (!form.getValues('name').trim()) {
        form.setValue('name', uploaded.name, { shouldValidate: true })
      }
      toast.success('本地音频已上传')
    },
    onError: (error) => {
      const err = error as { response?: { data?: { error?: string } }; message?: string }
      toast.error(err.response?.data?.error || err.message || '上传音频失败')
    },
  })

  const handleAudioFileSelected = (file: File | null | undefined) => {
    if (!file || uploadAudioMutation.isPending) return
    uploadAudioMutation.mutate(file)
  }

  const handleLyricFileSelected = async (file: File | null | undefined) => {
    if (!file) return
    try {
      const text = (await file.text()).trim()
      form.setValue('lyricsText', text)
      toast.success('已读取本地歌词')
    } catch {
      toast.error('读取歌词文件失败')
    }
  }

  return {
    form,
    isUploadingAudio: uploadAudioMutation.isPending,
    handleAudioFileSelected,
    handleLyricFileSelected,
  }
}
