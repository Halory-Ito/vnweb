'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { useCallback, useMemo, useRef, useState } from 'react'

import { searchGameImages } from '@/api'

import type { GameImageType } from '@/lib/game-image-sources'

type Filters = Omit<Parameters<typeof searchGameImages>[0], 'pagination'>
const sizes = { cover: 12, bg: 9, icon: 15, logo: 8 }

export function useInfiniteGameImages(imageType: GameImageType, open: boolean) {
  const [request, setRequest] = useState<{ filters: Filters; id: number }>()
  const scrollRef = useRef<HTMLDivElement>(null)
  const pageSize = sizes[imageType]
  const active = open && request?.filters.imageType === imageType ? request : undefined
  const reset = useCallback(() => setRequest(undefined), [])
  const search = useCallback((filters: Filters) => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'instant' })
    setRequest((prev) => ({ filters, id: (prev?.id ?? 0) + 1 }))
  }, [])
  const {
    data,
    hasNextPage,
    fetchNextPage,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    isLoading,
    isLoadingError,
    refetch,
    error,
  } = useInfiniteQuery({
    queryKey: ['game-image-search', 'infinite', active],
    enabled: !!active,
    initialPageParam: 1,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ pageParam, signal }) => {
      if (!active) throw new Error('未指定搜索条件')
      return (
        await searchGameImages(
          { ...active.filters, pagination: { page: pageParam, pageSize } },
          signal,
        )
      ).data
    },
    getNextPageParam: (last, _pages, page) => (page * pageSize < last.total ? page + 1 : undefined),
  })
  const images = useMemo(() => {
    const seen = new Set<string>()
    return (
      data?.pages
        .flatMap((page) => page.items)
        .filter((item) => {
          if (seen.has(item.url)) return false
          seen.add(item.url)
          return true
        }) ?? []
    )
  }, [data])
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetching) void fetchNextPage({ cancelRefetch: false })
  }, [fetchNextPage, hasNextPage, isFetching])
  const bottomRef = useCallback(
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
          if (!entry.isIntersecting || !node.isConnected) return
          observer.disconnect()
          loadMore()
        },
        { root: scrollRef.current, rootMargin: '0px 0px 100px' },
      )
      observer.observe(node)
      return () => observer.disconnect()
    },
    [hasNextPage, isFetching, isFetchNextPageError, loadMore],
  )
  return {
    images,
    isSearching: isLoading,
    matchedGameName: data?.pages[0]?.game?.name ?? '',
    search,
    reset,
    pagination: {
      scrollRef,
      bottomRef,
      hasNextPage,
      isFetchingNextPage,
      isFetchNextPageError,
      isLoadingError,
      loadMore,
      retry: () => void refetch(),
      searched: !!active,
      errorMessage:
        (error as { response?: { data?: { error?: string } } } | null)?.response?.data?.error ||
        error?.message,
    },
  }
}
export type InfiniteImagePagination = ReturnType<typeof useInfiniteGameImages>['pagination']
