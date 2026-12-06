'use client'

import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'

import { getOstSongCatalogApi } from '@/api'

import type { OstCatalogAlbum, OstSongInput, OstSongItem } from '@/types'

export type PickedOstTrack = OstSongInput & {
  sourceSongId: number
  sourceAlbumName: string
}

export function useOstTrackPicker(open: boolean, excludeOstId?: number) {
  const [selectedOstId, setSelectedOstId] = useState<string>('all')
  const [keyword, setKeyword] = useState('')
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  useEffect(() => {
    if (!open) {
      setSelectedOstId('all')
      setKeyword('')
      setSelectedIds([])
    }
  }, [open])

  const catalogQuery = useQuery({
    queryKey: ['ost-song-catalog', excludeOstId ?? 0],
    queryFn: () => getOstSongCatalogApi(excludeOstId),
    enabled: open,
  })

  const albums = useMemo(() => catalogQuery.data?.albums ?? [], [catalogQuery.data?.albums])
  const allSongs = useMemo(() => catalogQuery.data?.items ?? [], [catalogQuery.data?.items])

  const albumMap = useMemo(() => {
    const map = new Map<number, OstCatalogAlbum>()
    for (const album of albums) {
      map.set(album.id, album)
    }
    return map
  }, [albums])

  const filteredSongs = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    const targetOstId = selectedOstId === 'all' ? null : Number(selectedOstId)
    return allSongs.filter((song) => {
      if (targetOstId && song.ostId !== targetOstId) return false
      if (!kw) return true
      const album = albumMap.get(song.ostId)
      return (
        song.name.toLowerCase().includes(kw) ||
        Boolean(album?.name.toLowerCase().includes(kw)) ||
        Boolean(album?.gameName.toLowerCase().includes(kw)) ||
        Boolean(album?.gameNameCn.toLowerCase().includes(kw))
      )
    })
  }, [allSongs, albumMap, keyword, selectedOstId])

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds])

  const toggleSong = (songId: number) => {
    setSelectedIds((prev) =>
      prev.includes(songId) ? prev.filter((id) => id !== songId) : [...prev, songId],
    )
  }

  const allFilteredSelected =
    filteredSongs.length > 0 && filteredSongs.every((song) => selectedIdSet.has(song.id))

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredSongs.map((song) => song.id))
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)))
      return
    }
    setSelectedIds((prev) => {
      const next = new Set(prev)
      for (const song of filteredSongs) {
        next.add(song.id)
      }
      return Array.from(next)
    })
  }

  const getSelectedTracks = (): PickedOstTrack[] => {
    const songById = new Map<number, OstSongItem>(allSongs.map((song) => [song.id, song]))
    return selectedIds
      .map((id) => songById.get(id))
      .filter((song): song is OstSongItem => Boolean(song))
      .map((song) => ({
        sourceSongId: song.id,
        sourceAlbumName: albumMap.get(song.ostId)?.name ?? '未知专辑',
        name: song.name,
        url: song.url,
        mediaType: song.mediaType || '',
        lyricsText: song.lyricsText || '',
        lyricsPath: song.lyricsPath || '',
      }))
  }

  return {
    albums,
    albumMap,
    filteredSongs,
    selectedOstId,
    setSelectedOstId,
    keyword,
    setKeyword,
    selectedIds,
    selectedIdSet,
    allFilteredSelected,
    toggleSong,
    toggleSelectAllFiltered,
    clearSelection: () => setSelectedIds([]),
    getSelectedTracks,
    isLoading: catalogQuery.isLoading,
    isError: catalogQuery.isError,
    refetch: () => void catalogQuery.refetch(),
  }
}
