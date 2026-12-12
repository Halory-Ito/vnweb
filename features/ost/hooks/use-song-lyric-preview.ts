'use client'
import { useQuery } from '@tanstack/react-query'

import { lyricQuery } from '../lib/lyric-query'
import { isInternalLyricApiPath, isLocalAssetLyricPath, resolveSongLyricsPath } from '../ost-api'

import type { OstSongItem } from '@/types'

const REMOTE_URL_RE = /^https?:\/\//i

export function useSongLyricPreview(item: OstSongItem | null) {
  const inlineText = item?.lyricsText?.trim() ?? ''
  const path = resolveSongLyricsPath(item)
  const isRemote =
    !inlineText &&
    (REMOTE_URL_RE.test(path) || isInternalLyricApiPath(path) || isLocalAssetLyricPath(path))

  const query = useQuery({
    ...lyricQuery(path),
    enabled: Boolean(item) && isRemote,
  })

  const content = inlineText || query.data?.trim() || ''

  return {
    content,
    path,
    isRemote,
    isLoading: isRemote && query.isLoading,
    isError: isRemote && query.isError,
    isFetching: isRemote && query.isFetching,
    refetch: () => void query.refetch(),
  }
}
