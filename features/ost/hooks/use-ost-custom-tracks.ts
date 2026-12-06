'use client'

import { useCallback, useState } from 'react'
import { toast } from 'sonner'

import { parseLocalAudioSelection, stripFileExtension } from '../lib/local-audio-files'
import { uploadOstAudioApi } from '@/api'

import type { PickedOstTrack } from './use-ost-track-picker'
import type { OstSongInput } from '@/types'

export type CustomOstTrackDraft =
  | {
      id: string
      kind: 'existing'
      sourceAlbumName: string
      name: string
      url: string
      mediaType: string
      lyricsText: string
      lyricsPath: string
    }
  | {
      id: string
      kind: 'local'
      file: File
      name: string
      mediaType: string
      lyricsText: string
    }

export function useOstCustomTracks() {
  const [tracks, setTracks] = useState<CustomOstTrackDraft[]>([])
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null)
  const [isUploadingAudio, setIsUploadingAudio] = useState(false)

  const resetTracks = useCallback(() => {
    setTracks([])
    setUploadProgress(null)
    setIsUploadingAudio(false)
  }, [])

  const addPickedTracks = useCallback((picked: PickedOstTrack[]) => {
    if (picked.length === 0) return
    setTracks((prev) => [
      ...prev,
      ...picked.map((item, index) => ({
        id: `existing-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
        kind: 'existing' as const,
        sourceAlbumName: item.sourceAlbumName,
        name: item.name,
        url: item.url,
        mediaType: item.mediaType ?? '',
        lyricsText: item.lyricsText ?? '',
        lyricsPath: item.lyricsPath ?? '',
      })),
    ])
  }, [])

  const addLocalFiles = useCallback(async (files: FileList | File[]) => {
    const { audioDrafts, unmatchedLyrics, ignoredCount } = await parseLocalAudioSelection(files)

    setTracks((prev) => {
      const updated = prev.map((item) => {
        if (item.kind !== 'local' || item.lyricsText) return item
        const key = stripFileExtension(item.file.name).trim().toLowerCase()
        const matched = unmatchedLyrics.get(key)
        return matched ? { ...item, lyricsText: matched } : item
      })

      const appended: CustomOstTrackDraft[] = audioDrafts.map((draft) => ({
        id: `local-${draft.id}`,
        kind: 'local',
        file: draft.file,
        name: draft.name,
        mediaType: draft.mediaType,
        lyricsText: draft.lyricsText,
      }))

      return [...updated, ...appended]
    })

    if (ignoredCount > 0) {
      toast.info(`已跳过 ${ignoredCount} 个不支持的文件`)
    }
  }, [])

  const updateTrackName = useCallback((id: string, name: string) => {
    setTracks((prev) => prev.map((item) => (item.id === id ? { ...item, name } : item)))
  }, [])

  const removeTrack = useCallback((id: string) => {
    setTracks((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const moveTrack = useCallback((index: number, direction: -1 | 1) => {
    setTracks((prev) => {
      const target = index + direction
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return next
    })
  }, [])

  const resolveSongsForSubmit = useCallback(async (): Promise<OstSongInput[] | null> => {
    const localCount = tracks.filter((track) => track.kind === 'local').length
    let uploadedLocal = 0

    if (localCount > 0) {
      setIsUploadingAudio(true)
      setUploadProgress({ done: 0, total: localCount })
    }

    const result: OstSongInput[] = []
    const failedFiles: string[] = []

    try {
      for (const track of tracks) {
        if (track.kind === 'existing') {
          const name = track.name.trim()
          if (name && track.url.trim()) {
            result.push({
              name,
              url: track.url.trim(),
              mediaType: track.mediaType,
              lyricsText: track.lyricsText,
              lyricsPath: track.lyricsPath,
            })
          }
          continue
        }

        try {
          const uploaded = await uploadOstAudioApi(track.file)
          result.push({
            name: track.name.trim() || uploaded.name,
            url: uploaded.url,
            mediaType: track.mediaType || uploaded.mediaType,
            lyricsText: track.lyricsText,
            lyricsPath: '',
          })
        } catch {
          failedFiles.push(track.file.name)
        } finally {
          uploadedLocal += 1
          setUploadProgress({ done: uploadedLocal, total: localCount })
        }
      }

      if (failedFiles.length > 0) {
        toast.error(`${failedFiles.length} 首本地歌曲上传失败`, {
          description: failedFiles.slice(0, 3).join('、'),
        })
        return null
      }

      return result
    } finally {
      setIsUploadingAudio(false)
      setUploadProgress(null)
    }
  }, [tracks])

  return {
    tracks,
    uploadProgress,
    isUploadingAudio,
    resetTracks,
    addPickedTracks,
    addLocalFiles,
    updateTrackName,
    removeTrack,
    moveTrack,
    resolveSongsForSubmit,
  }
}
