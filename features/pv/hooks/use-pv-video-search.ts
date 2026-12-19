import { useInfiniteQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useRef, useState, useMemo, useCallback } from 'react'

import { isVideoCover } from '../lib/pv-cover-options'
import { searchPvVideos } from '../pv-api'
import { useEnabledPlatforms } from '@/hooks/use-enabled-platforms'

import type { GameOption, PvFormState, PvSearchPlatform, PvVideoResult } from '../types'

export type SearchProps = {
  form: PvFormState
  games: GameOption[]
  onNameChange: (name: string) => void
  onUrlChange: (url: string) => void
  onMetadataChange: (metadata: PvFormState['metadata']) => void
}

export function usePvVideoSearch({
  form,
  games,
  onNameChange,
  onUrlChange,
  onMetadataChange,
}: SearchProps) {
  const { isPlatformEnabled, isLoading, hasPlatformLoadError, retryPlatformLoad } =
    useEnabledPlatforms()
  const platforms = (['bilibili', 'youtube', 'steam'] as const).filter((key) =>
    isPlatformEnabled(key, 'video-service'),
  )
  const [source, setSource] = useState<PvSearchPlatform>('bilibili')
  const platform = platforms.includes(source) ? source : platforms[0]
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const last = useRef<PvVideoResult | null>(null)
  const query = useInfiniteQuery({
    queryKey: ['pv-video-search', platform, keyword],
    enabled: open && !!platform && !!keyword,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => searchPvVideos(platform, keyword, pageParam, signal),
    getNextPageParam: (last) => last.nextPage,
    staleTime: 60000,
    retry: false,
    refetchOnWindowFocus: false,
  })
  const items = useMemo(() => {
    const videos = new Map<string, PvVideoResult>()
    for (const page of query.data?.pages ?? [])
      for (const item of page.items) {
        if (!videos.has(item.url)) videos.set(item.url, item)
      }
    return [...videos.values()]
  }, [query.data])
  const { hasNextPage, isFetching, isFetchNextPageError, fetchNextPage } = query
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetching) void fetchNextPage({ cancelRefetch: false })
  }, [hasNextPage, isFetching, fetchNextPage])
  const observeBottom = useCallback(
    (node: HTMLDivElement | null) => {
      if (
        !node ||
        !hasNextPage ||
        isFetching ||
        isFetchNextPageError ||
        typeof IntersectionObserver === 'undefined'
      )
        return
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && node.isConnected) {
            observer.disconnect()
            loadMore()
          }
        },
        { root: node.parentElement, rootMargin: '0px 0px 80px' },
      )
      observer.observe(node)
      return () => observer.disconnect()
    },
    [hasNextPage, isFetching, isFetchNextPageError, loadMore],
  )
  function defaultInput(key: PvSearchPlatform) {
    const game = games.find((item) => item.id === form.gameId)?.label
    return (
      key === 'steam'
        ? game || form.name
        : [game, form.name || form.metadata.category].filter(Boolean).join(' ')
    ).slice(0, 120)
  }
  function changeOpen(next: boolean) {
    if (next) {
      setInput(defaultInput(platform))
    }
    setKeyword('')
    setOpen(next)
  }
  function submit() {
    const term = input.trim()
    if (!term || !platform || (term === keyword && query.isFetching)) return
    if (term === keyword) void query.refetch()
    else setKeyword(term)
  }
  function select(item: PvVideoResult) {
    if (!form.name.trim() || form.name === last.current?.title) onNameChange(item.title)
    const { cover, videoCover, duration } = form.metadata
    onUrlChange(item.url)
    onMetadataChange({
      ...form.metadata,
      videoCover: item.cover,
      uploader: item.author,
      publishedAt: item.publishedAt ?? '',
      year: item.publishedAt?.slice(0, 4) ?? '',
      cover: cover && cover !== videoCover && !isVideoCover(cover) ? cover : item.cover,
      duration: !duration || duration === last.current?.duration ? item.duration : duration,
    })
    last.current = item
    changeOpen(false)
  }
  const error = query.isError
    ? (isAxiosError(query.error) && query.error.response?.data?.error) || '搜索失败，请重试'
    : null
  return {
    platforms,
    platform,
    open,
    changeOpen,
    input,
    setInput,
    submit,
    select,
    query,
    items,
    loadMore,
    observeBottom,
    keyword,
    error,
    isLoading,
    hasPlatformLoadError,
    retryPlatformLoad,
    changeSource: (value: string) => {
      const next = platforms.find((key) => key === value)
      if (!next) return
      if (input === defaultInput(platform)) setInput(defaultInput(next))
      setSource(next)
      setKeyword('')
    },
  }
}
