'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'

import { getGuideListPageApi } from '@/features/guide/guide-api'
import { useDebounce } from '@/hooks/use-debounce'

export function useGuideList(keyword: string, pageSize: number) {
  const search = useDebounce(keyword.trim(), 300)
  const query = useInfiniteQuery({
    queryKey: ['guide-list', 'pages', search, pageSize],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getGuideListPageApi({ keyword: search, page: pageParam, pageSize }, signal),
    getNextPageParam: ({ page, totalPages }) => (page < totalPages ? page + 1 : undefined),
  })

  const items = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data])
  const { fetchNextPage, hasNextPage, isFetching, isFetchNextPageError } = query

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetching) void fetchNextPage({ cancelRefetch: false })
  }, [fetchNextPage, hasNextPage, isFetching])

  const observeBottom = useCallback(
    (node: HTMLDivElement | null) => {
      if (
        !node ||
        isFetching ||
        isFetchNextPageError ||
        typeof IntersectionObserver === 'undefined'
      ) {
        return
      }
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && node.isConnected) {
          observer.disconnect()
          loadMore()
        }
      })
      observer.observe(node)
      return () => observer.disconnect()
    },
    [isFetchNextPageError, isFetching, loadMore],
  )

  return {
    search,
    items,
    total: query.data?.pages[0]?.total ?? 0,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    isFetchNextPageError,
    loadMore,
    observeBottom,
  }
}
