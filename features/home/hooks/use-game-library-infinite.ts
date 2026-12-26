'use client'

import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'

import { GAME_LIBRARY_SORT_OPTIONS, normalizeGameLibrarySortField } from '../lib/library-grouping'
import { useDebounce } from '@/hooks/use-debounce'
import { gameLibraryCardsInfiniteQuery } from '@/lib/game-library-queries'

import type { LibraryGroup } from '../lib/library-grouping'
import type { GameCardFilterOption, GameLibrarySortField, GameLibrarySortOrder } from '@/types/game'

const EMPTY_OPTIONS: { status: GameCardFilterOption[]; developer: GameCardFilterOption[] } = {
  status: [],
  developer: [],
}

export function useGameLibraryInfinite({
  enabled,
  includeNsfw,
  groupBy,
  folderKey,
  keyword,
}: {
  enabled: boolean
  includeNsfw: boolean
  groupBy: LibraryGroup
  folderKey?: string
  keyword: string
}) {
  const debouncedKeyword = useDebounce(keyword, 250)
  const activeKeyword = keyword ? debouncedKeyword : ''
  const scopeKey = `${includeNsfw}:${folderKey === undefined ? '' : groupBy}:${folderKey ?? ''}`

  const [filterState, setFilterState] = useState({
    scopeKey,
    status: '',
    developer: '',
  })
  const [field, setField] = useState<GameLibrarySortField>('last_run')
  const [order, setOrder] = useState<GameLibrarySortOrder>('desc')

  const status = filterState.scopeKey === scopeKey ? filterState.status : ''
  const developer = filterState.scopeKey === scopeKey ? filterState.developer : ''

  const setStatus = useCallback(
    (nextStatus: string) => {
      setFilterState((prev) => ({
        scopeKey,
        status: nextStatus,
        developer: prev.scopeKey === scopeKey ? prev.developer : '',
      }))
    },
    [scopeKey],
  )

  const setDeveloper = useCallback(
    (nextDeveloper: string) => {
      setFilterState((prev) => ({
        scopeKey,
        status: prev.scopeKey === scopeKey ? prev.status : '',
        developer: nextDeveloper,
      }))
    },
    [scopeKey],
  )

  const query = useInfiniteQuery({
    ...gameLibraryCardsInfiniteQuery({
      includeNsfw,
      groupBy,
      folderKey,
      keyword: activeKeyword,
      status,
      developer,
      sort: field,
      order,
    }),
    enabled,
    placeholderData: keepPreviousData,
  })

  const options = query.data?.pages[0]?.filterOptions ?? EMPTY_OPTIONS
  const activeStatus = options.status.some(({ value }) => value === status) ? status : ''
  const activeDeveloper = options.developer.some(({ value }) => value === developer)
    ? developer
    : ''
  const activeCount = Number(Boolean(activeStatus)) + Number(Boolean(activeDeveloper))

  const items = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data])
  const total = query.data?.pages[0]?.total ?? items.length

  const { fetchNextPage, hasNextPage, isFetching, isFetchNextPageError } = query

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetching) {
      void fetchNextPage({ cancelRefetch: false })
    }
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
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && node.isConnected) {
            observer.disconnect()
            loadMore()
          }
        },
        { rootMargin: '240px 0px' },
      )
      observer.observe(node)
      return () => observer.disconnect()
    },
    [isFetchNextPageError, isFetching, loadMore],
  )

  const changeField = useCallback((value: string) => {
    setField(normalizeGameLibrarySortField(value))
  }, [])

  const toggleOrder = useCallback(() => {
    setOrder((current) => (current === 'asc' ? 'desc' : 'asc'))
  }, [])

  return {
    query,
    items,
    total,
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage: query.isFetchingNextPage,
    isFetchNextPageError,
    loadMore,
    observeBottom,
    filters: {
      activeCount,
      isSearching: Boolean(keyword),
      fields: [
        { label: '游玩状态', value: activeStatus, options: options.status, onChange: setStatus },
        {
          label: '开发商',
          value: activeDeveloper,
          options: options.developer,
          onChange: setDeveloper,
        },
      ],
    },
    sortControls: {
      field,
      order,
      sortOptions: GAME_LIBRARY_SORT_OPTIONS,
      changeField,
      toggleOrder,
    },
  }
}
