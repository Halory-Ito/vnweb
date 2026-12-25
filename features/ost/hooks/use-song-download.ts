'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { downloadOstSongApi, getOstSongDownloadMetaApi } from '@/api'
import { sanitizeOstDownloadName } from '@/lib/ost-song-download'
import { saveExport } from '@/lib/save-export'

import type { OstSongItem } from '@/types'

async function readDownloadError(error: unknown): Promise<string> {
  if (isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      const payload = JSON.parse(await error.response.data.text()) as { error?: string }
      if (payload.error) return payload.error
    } catch {
      // Fall through to the generic message.
    }
  }
  if (error instanceof Error && error.message) return error.message
  return '下载失败，请稍后重试'
}

export function useSongDownload(item: OstSongItem | null, close: () => void) {
  const [name, setName] = useState(item?.name ?? '')
  const [quality, setQuality] = useState('')

  useEffect(() => {
    setName(item?.name ?? '')
    setQuality('')
  }, [item])

  const metaQuery = useQuery({
    queryKey: ['ost-song-download-meta', item?.id],
    queryFn: ({ signal }) => {
      if (!item) throw new Error('未选择曲目')
      return getOstSongDownloadMetaApi(item.id, signal)
    },
    enabled: Boolean(item?.id),
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  })

  const selectedQuality = quality || metaQuery.data?.defaultValue || ''
  const filename = sanitizeOstDownloadName(name)

  const download = useMutation({
    retry: false,
    mutationFn: async () => {
      if (!item) throw new Error('未选择曲目')
      const kind = metaQuery.data?.kind
      const result = await downloadOstSongApi({
        id: item.id,
        filename,
        ...(kind === 'enhanced' ? { quality: selectedQuality } : {}),
        ...(kind === 'meting' ? { bitrate: Number(selectedQuality) } : {}),
      })
      return saveExport(result.blob, result.fileName)
    },
    onSuccess: (saved) => {
      if (!saved) return
      toast.success('已开始下载', { description: saved.path ?? filename })
      close()
    },
    onError: async (error) => {
      toast.error(await readDownloadError(error))
    },
  })

  return {
    name,
    setName,
    quality: selectedQuality,
    setQuality,
    options: metaQuery.data?.options ?? [],
    kind: metaQuery.data?.kind,
    loadingMeta: metaQuery.isFetching,
    metaFailed: metaQuery.isError,
    retryMeta: () => void metaQuery.refetch(),
    pending: download.isPending,
    valid:
      Boolean(filename) && Boolean(selectedQuality) && !download.isPending && !metaQuery.isFetching,
    start: () => download.mutate(),
  }
}
