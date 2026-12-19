import { useMutation, useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useEffect, useRef, useState } from 'react'

import { isVideoCover } from '../lib/pv-cover-options'
import { getOnlinePv, getPvDownloadCover, getPvPublication } from '../pv-api'
import { usePvCoverOptions } from './use-pv-cover-options'
import { buildGameImagePreviewUrl } from '@/lib/game-image-preview'

import type { PvItem } from '../types'

export type DownloadSource = {
  name: string
  link: string
  source?: string
  height: number
  levels: number[]
  metadata?: PvItem['metadata']
}

function save(file: Blob | string, name: string) {
  const anchor = document.createElement('a')
  anchor.href = typeof file === 'string' ? file : URL.createObjectURL(file)
  const ext =
    typeof file === 'string'
      ? anchor.protocol === 'blob:'
        ? 'mp4'
        : anchor.pathname.split('.').pop()
      : file.type.split('/')[1]?.replace('jpeg', 'jpg') || 'mp4'
  anchor.download = name + '.' + ext
  anchor.target = '_blank'
  anchor.rel = 'noopener noreferrer'
  anchor.click()
  if (typeof file !== 'string') window.setTimeout(() => URL.revokeObjectURL(anchor.href), 60000)
}

export function usePvDownload(input: DownloadSource, close: () => void) {
  const { link, source, metadata } = input
  const [name, setName] = useState(input.name)
  const [height, setHeight] = useState(input.height)
  const [include, setInclude] = useState(false)
  const [choice, choose] = useState('')
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])
  const publication = useQuery({
    queryKey: ['pv-publication', link],
    queryFn: ({ signal }) => getPvPublication(link, signal),
    enabled:
      !!link && (!input.levels.length || (!metadata?.videoCover && link.includes('bilibili.com'))),
    staleTime: 300000,
    retry: false,
    refetchOnWindowFocus: false,
  })
  const levels = Array.from(
    new Set([...input.levels, ...(publication.data?.heights ?? []), input.height]),
  )
    .filter((h) => h > 0 && h <= 4320)
    .sort((a, b) => b - a)
  const original = metadata?.videoCover || publication.data?.thumbnail
  const options = usePvCoverOptions(
    include ? link : '',
    include && isVideoCover(original) ? original : undefined,
  )
  const covers = new Map<string, string>()
  if (metadata?.cover) covers.set(metadata.cover, '当前 PV 封面')
  for (const item of options ?? [])
    if (include && !covers.has(item.src)) covers.set(item.src, item.width + ' × ' + item.height)
  const cover = covers.has(choice) ? choice : covers.keys().next().value
  const filename = name
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, '_')
    .trim()
    .slice(0, 120)
    .replace(/[. ]+$/, '')
  const download = useMutation({
    retry: false,
    mutationFn: async () => {
      const abort = new AbortController()
      controller.current = abort
      let image: Blob | undefined
      if (include && cover) {
        try {
          const url = new URL(buildGameImagePreviewUrl(cover), window.location.href)
          if (!['https:', 'http:'].includes(url.protocol)) throw new Error()
          image = await getPvDownloadCover(url.href, abort.signal)
        } catch {
          throw new Error('封面读取失败，请更换封面或取消勾选')
        }
      }
      const video =
        source && height === input.height ? source : await getOnlinePv(link, abort.signal, height)
      if (abort.signal.aborted) return
      save(video, filename)
      if (image) save(image, filename)
    },
    onSuccess: close,
  })
  const error = download.error
  const message = !error
    ? ''
    : isAxiosError(error)
      ? error.response?.status === 413
        ? '视频超过 500 MB'
        : '下载失败，请检查网络或尝试其他清晰度'
      : error.message
  return {
    name,
    setName,
    height,
    setHeight,
    levels,
    include,
    setInclude,
    cover,
    covers,
    choose,
    canInclude: !!metadata?.cover || !!link,
    loading: publication.isFetching,
    failed: publication.isError,
    retry: () => void publication.refetch(),
    loadingCover: !options || publication.isFetching,
    pending: download.isPending,
    message,
    valid: !!filename && (!include || !!cover) && !download.isPending,
    start: () => download.mutate(),
  }
}
