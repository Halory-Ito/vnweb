'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'

import {
  parseLocalAudioSelection,
  stripFileExtension,
  type LocalAudioDraft,
} from '../lib/local-audio-files'
import { uploadOstAudioApi } from '@/api'

import type { OstSongInput } from '@/types'

export function useOstLocalUpload(
  open: boolean,
  onUploaded: (songs: OstSongInput[]) => Promise<void>,
) {
  const [drafts, setDrafts] = useState<LocalAudioDraft[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)

  useEffect(() => {
    if (!open) {
      setDrafts([])
      setIsUploading(false)
      setProgress(null)
    }
  }, [open])

  const addFiles = useCallback(async (files: FileList | File[]) => {
    const { audioDrafts, unmatchedLyrics, ignoredCount } = await parseLocalAudioSelection(files)

    setDrafts((prev) => {
      const merged = prev.map((item) => {
        if (item.lyricsText) return item
        const key = stripFileExtension(item.file.name).trim().toLowerCase()
        const lyric = unmatchedLyrics.get(key)
        return lyric ? { ...item, lyricsText: lyric } : item
      })
      return [...merged, ...audioDrafts]
    })

    if (ignoredCount > 0) {
      toast.info(`已跳过 ${ignoredCount} 个不支持的文件`)
    }
  }, [])

  const updateName = useCallback((id: string, name: string) => {
    setDrafts((prev) => prev.map((item) => (item.id === id ? { ...item, name } : item)))
  }, [])

  const removeDraft = useCallback((id: string) => {
    setDrafts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const clearDrafts = useCallback(() => {
    setDrafts([])
  }, [])

  const submit = useCallback(async () => {
    if (drafts.length === 0 || isUploading) return

    setIsUploading(true)
    setProgress({ done: 0, total: drafts.length })
    const uploadedSongs: OstSongInput[] = []
    const failedNames: string[] = []

    try {
      for (let index = 0; index < drafts.length; index++) {
        const draft = drafts[index]
        try {
          const uploaded = await uploadOstAudioApi(draft.file)
          uploadedSongs.push({
            name: draft.name.trim() || uploaded.name,
            url: uploaded.url,
            mediaType: draft.mediaType || uploaded.mediaType,
            lyricsText: draft.lyricsText,
            lyricsPath: '',
          })
        } catch {
          failedNames.push(draft.file.name)
        }
        setProgress({ done: index + 1, total: drafts.length })
      }

      if (uploadedSongs.length > 0) {
        await onUploaded(uploadedSongs)
      }

      if (failedNames.length > 0) {
        toast.error(`${failedNames.length} 首音频上传失败`, {
          description: failedNames.slice(0, 3).join('、'),
        })
      }
    } finally {
      setIsUploading(false)
      setProgress(null)
    }
  }, [drafts, isUploading, onUploaded])

  return {
    drafts,
    isUploading,
    progress,
    addFiles,
    updateName,
    removeDraft,
    clearDrafts,
    submit,
  }
}
