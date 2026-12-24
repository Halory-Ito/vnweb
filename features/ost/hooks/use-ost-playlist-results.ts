import { useInfiniteQuery } from '@tanstack/react-query'
import { useCallback, useMemo, useRef, useState } from 'react'

import {
  listNeteaseSubscribedAlbumsPage,
  listNeteaseUserPlaylistsPage,
  type OstPlaylistSearchPage,
} from '../ost-api'
import { DEFAULT_OST_SEARCH_PAGE_SIZE, getOstSearchAlbumKey } from './use-ost-search-results'

import type { UnifiedSearchResult } from '../types'
import type { OstSearchSession } from './use-ost-search-results'

function isLibraryPage(page: OstSearchSession['initialPage']): page is OstPlaylistSearchPage {
  return 'user' in page
}

export function useOstPlaylistResults(session: OstSearchSession, open: boolean) {
  const [selected, setSelected] = useState<UnifiedSearchResult[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)
  const enabled = open && session.kind !== 'album'
  const initialPage = isLibraryPage(session.initialPage) ? session.initialPage : undefined
  const isCollection = session.kind === 'collection'

  const query = useInfiniteQuery({
    queryKey: [
      isCollection ? 'ost-collection-search' : 'ost-playlist-search',
      session.id,
      session.service,
      session.keyword,
    ],
    enabled,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => {
      const params = {
        uid: session.keyword,
        page: pageParam,
        pageSize: DEFAULT_OST_SEARCH_PAGE_SIZE,
        service: session.service,
      }
      return isCollection
        ? listNeteaseSubscribedAlbumsPage(params, signal)
        : listNeteaseUserPlaylistsPage(params, signal)
    },
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    staleTime: 5 * 60_000,
    ...(initialPage
      ? {
          initialData: { pages: [initialPage], pageParams: [1] },
          initialDataUpdatedAt: session.fetchedAt,
        }
      : {}),
  })

  const items = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data])
  const user = query.data?.pages[0]?.user ?? initialPage?.user
  const { fetchNextPage, hasNextPage, isFetching, isFetchingNextPage, isFetchNextPageError } = query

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
    [hasNextPage, isFetchNextPageError, isFetching, loadMore],
  )

  const selectedKeys = new Set(selected.map(getOstSearchAlbumKey))

  return {
    items,
    user,
    selected,
    isSelected: (album: UnifiedSearchResult) => selectedKeys.has(getOstSearchAlbumKey(album)),
    toggleAlbum: (album: UnifiedSearchResult, checked: boolean) => {
      const key = getOstSearchAlbumKey(album)
      setSelected((previous) =>
        checked
          ? previous.some((item) => getOstSearchAlbumKey(item) === key)
            ? previous
            : [...previous, album]
          : previous.filter((item) => getOstSearchAlbumKey(item) !== key),
      )
    },
    isFetching: query.isFetching && !isFetchingNextPage,
    isFetchingNextPage,
    isError: query.isError && items.length === 0,
    isFetchNextPageError,
    hasNextPage,
    retry: () => void query.refetch(),
    loadMore,
    scrollRef,
    bottomRef,
    reset: () => setSelected([]),
  }
}
