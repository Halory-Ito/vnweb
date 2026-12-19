import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'

import { getPvListOptions, getPvManageList } from '@/api'
import { useDebounce } from '@/hooks/use-debounce'
import { DEFAULT_PV_CATEGORIES } from '@/lib/pv-library'

import type { PvListFilters, PvListParams } from '@/types'

const emptyOptions = { style: [], year: [], character: [], purpose: [], source: [] }

export function usePvPages(keyword: string, category: string | null, filters: PvListFilters) {
  const search = useDebounce(keyword.trim(), 250)
  const options = useQuery({
    queryKey: ['pv-manage', 'options'],
    queryFn: ({ signal }) => getPvListOptions(signal),
    staleTime: 60000,
  })
  const categories = options.data?.categories ?? DEFAULT_PV_CATEGORIES
  const activeCategory =
    category && options.data && !categories.includes(category) ? null : category
  const params = { keyword: search, category: activeCategory, ...filters }
  const grid = usePvGrid(params)
  return {
    ...grid,
    category: activeCategory,
    categories,
    filterOptions: options.data?.options ?? emptyOptions,
    options,
  }
}

export function usePvGrid(params: PvListParams) {
  const query = useInfiniteQuery({
    enabled: params.gameId === undefined || params.gameId > 0,
    queryKey: ['pv-manage', 'pages', params],
    initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam, signal }) => getPvManageList({ ...params, cursor: pageParam }, signal),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  })
  const items = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data])
  const { fetchNextPage, isFetching, isFetchNextPageError, hasNextPage } = query
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetching) void fetchNextPage({ cancelRefetch: false })
  }, [hasNextPage, isFetching, fetchNextPage])
  const observeBottom = useCallback(
    (node: HTMLDivElement | null) => {
      if (
        !node ||
        isFetching ||
        isFetchNextPageError ||
        typeof IntersectionObserver === 'undefined'
      )
        return
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && node.isConnected) {
          observer.disconnect()
          loadMore()
        }
      })
      observer.observe(node)
      return () => observer.disconnect()
    },
    [isFetching, isFetchNextPageError, loadMore],
  )
  return {
    query,
    items,
    total: query.data?.pages[0]?.total ?? 0,
    hasMore: hasNextPage,
    observeBottom,
    loadMore,
  }
}
