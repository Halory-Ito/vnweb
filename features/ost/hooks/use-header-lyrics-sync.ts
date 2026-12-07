'use client'

import { useAtomValue, useSetAtom } from 'jotai'
import { useEffect, useMemo } from 'react'

import { headerLyricSnapshotAtom, resolveHeaderLyricLines } from '../lib/header-lyrics'
import { findActiveCueIndex } from '../lib/parse-lrc'
import { lyricTracksAtom, useSongLyricsData } from './use-player-lyrics'

import type { OstSongItem } from '@/types'

export function useHeaderLyricsSync(
  song: OstSongItem,
  albumName: string | undefined,
  time: number,
  isPlaying: boolean,
) {
  const tracks = useAtomValue(lyricTracksAtom)
  const setSnapshot = useSetAtom(headerLyricSnapshotAtom)
  const { parsed } = useSongLyricsData(song)

  const activeIndex = useMemo(() => findActiveCueIndex(parsed.cues, time), [parsed.cues, time])
  const activeCue = activeIndex >= 0 ? parsed.cues[activeIndex] : undefined
  const hasSyncedLyrics = parsed.cues.length > 0

  const { primary, secondary } = useMemo(
    () => (activeCue ? resolveHeaderLyricLines(activeCue, tracks) : { primary: song.name }),
    [activeCue, song.name, tracks],
  )

  const cueKey = activeCue
    ? `${song.id}:${activeIndex}:${primary}:${secondary ?? ''}`
    : `${song.id}:title:${song.name}`

  useEffect(() => {
    setSnapshot({
      songId: song.id,
      songName: song.name,
      albumName,
      isPlaying,
      hasSyncedLyrics,
      cueKey,
      primary,
      secondary,
    })
  }, [
    song.id,
    song.name,
    albumName,
    isPlaying,
    hasSyncedLyrics,
    cueKey,
    primary,
    secondary,
    setSnapshot,
  ])

  useEffect(() => () => setSnapshot(null), [setSnapshot])
}
