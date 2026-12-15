'use client'

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useAtomValue } from 'jotai'
import { useCallback, useEffect, useMemo, useRef, useLayoutEffect, useState } from 'react'
import { toast } from 'sonner'

import {
  getDiscoverGamesApi,
  getDiscoverSettingsApi,
  updateDiscoverSettingsApi,
  type DiscoverSettings,
} from '../discover-api'
import {
  countActiveDiscoverFilters,
  createEmptyDiscoverFilters,
  DEFAULT_DISCOVER_PAGE_SIZE,
  DISCOVER_PROVIDERS,
  getDefaultDiscoverSort,
  getDiscoverSortOptions,
} from '../lib/discover-config'
import { showNsfwAtom } from '@/atom/global'
import { useEnabledPlatforms } from '@/hooks/use-enabled-platforms'

import type { DiscoverFilters, DiscoverProvider, DiscoverSort } from '../types'

function resolveErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const message = error.response?.data?.error
    if (typeof message === 'string' && message.trim()) return message
    if (!error.response) return '网络请求失败，请检查网络连接'
  }
  return '加载外部游戏库失败，请稍后重试'
}

export function useDiscoverGames() {
  const queryClient = useQueryClient()
  const showNsfw = useAtomValue(showNsfwAtom)
  const platforms = useEnabledPlatforms()
  const { isPlatformEnabled } = platforms

  const settingsQuery = useQuery({
    queryKey: ['discover-settings'],
    queryFn: getDiscoverSettingsApi,
    staleTime: 5 * 60_000,
  })

  const settingsMutation = useMutation({
    mutationFn: updateDiscoverSettingsApi,
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: ['discover-settings'] })
      const previous = queryClient.getQueryData<DiscoverSettings>(['discover-settings'])
      queryClient.setQueryData<DiscoverSettings>(['discover-settings'], next)
      return { previous }
    },
    onError: (_error, _next, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['discover-settings'], context.previous)
      }
      toast.error('保存无图模式设置失败')
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(['discover-settings'], saved)
    },
  })

  const noImageMode = settingsQuery.data?.noImageMode ?? false

  const enabledProviders = useMemo(
    () => DISCOVER_PROVIDERS.filter((item) => isPlatformEnabled(item.id, 'library-import')),
    [isPlatformEnabled],
  )

  const [selectedProvider, setSelectedProvider] = useState<DiscoverProvider>('vndb')
  const [sort, setSort] = useState<DiscoverSort>('rank')
  const [filters, setFilters] = useState<DiscoverFilters>(() => createEmptyDiscoverFilters())
  const [searchInput, setSearchInput] = useState('')
  const [keyword, setKeyword] = useState('')

  const provider: DiscoverProvider | null = useMemo(() => {
    if (enabledProviders.length === 0) return null
    const matched = enabledProviders.find((item) => item.id === selectedProvider)
    return matched ? matched.id : enabledProviders[0].id
  }, [enabledProviders, selectedProvider])

  useEffect(() => {
    const trimmed = searchInput.trim()
    if (trimmed === keyword) return

    const timer = window.setTimeout(() => {
      setKeyword(trimmed)
      if (trimmed) {
        setSort((prev) => (prev === 'match' ? prev : 'match'))
      } else {
        const fallback = provider ? getDefaultDiscoverSort(provider) : 'rank'
        setSort((prev) => (prev === 'match' ? fallback : prev))
      }
    }, 400)

    return () => window.clearTimeout(timer)
  }, [searchInput, keyword, provider])

  const sortOptions = useMemo(
    () => (provider ? getDiscoverSortOptions(provider, Boolean(keyword)) : []),
    [provider, keyword],
  )

  const activeSort: DiscoverSort = useMemo(() => {
    if (sortOptions.some((option) => option.value === sort)) return sort
    return sortOptions[0]?.value ?? 'rank'
  }, [sort, sortOptions])

  const isPlatformsLoading =
    platforms.isLoading || (provider === null && platforms.isRefreshingVisibility)
  const containerRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    containerRef.current?.scrollTo({ top: 0, behavior: 'instant' })
  }, [provider, activeSort, keyword, filters, showNsfw])

  const query = useInfiniteQuery({
    queryKey: ['discover', 'infinite', provider, activeSort, keyword, filters, showNsfw],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getDiscoverGamesApi(
        {
          provider: provider!,
          sort: activeSort,
          keyword,
          includeNsfw: showNsfw,
          page: pageParam,
          pageSize: DEFAULT_DISCOVER_PAGE_SIZE,
          filters,
        },
        signal,
      ),
    enabled: provider !== null && !isPlatformsLoading,
    getNextPageParam: (last) => (last.hasMore && last.page < 500 ? last.page + 1 : undefined),
    refetchOnWindowFocus: false,
    staleTime: 60_000,
    retry: false,
  })

  const handleProviderChange = useCallback(
    (next: DiscoverProvider) => {
      setSelectedProvider(next)
      setFilters(createEmptyDiscoverFilters(next))
      setSort(keyword ? 'match' : getDefaultDiscoverSort(next))
    },
    [keyword],
  )

  const handleApplyQuery = useCallback((nextSort: DiscoverSort, nextFilters: DiscoverFilters) => {
    setSort(nextSort)
    setFilters(nextFilters)
  }, [])

  const handleClearSearch = useCallback(() => {
    setSearchInput('')
    setKeyword('')
    const fallback = provider ? getDefaultDiscoverSort(provider) : 'rank'
    setSort((prev) => (prev === 'match' ? fallback : prev))
  }, [provider])

  const handleNoImageModeChange = useCallback(
    (checked: boolean) => {
      settingsMutation.mutate({ noImageMode: checked })
    },
    [settingsMutation],
  )

  const { items, emptyBatches } = useMemo(() => {
    const seen = new Set<string>()
    let emptyBatches = 0
    const items =
      query.data?.pages.flatMap((page) => {
        const added = page.items.filter((item) => {
          if (seen.has(item.id)) return false
          seen.add(item.id)
          return true
        })
        emptyBatches = added.length ? 0 : emptyBatches + 1
        return added
      }) ?? []
    return { items, emptyBatches }
  }, [query.data])

  // 避免上游重复返回同一页或连续被过滤时，触底标记持续发起请求。
  const manualLoad = emptyBatches >= 3 || typeof IntersectionObserver === 'undefined'
  const { fetchNextPage, isFetching, isFetchNextPageError, hasNextPage } = query
  const loadMore = useCallback(() => {
    if (!isFetching && hasNextPage) void fetchNextPage({ cancelRefetch: false })
  }, [fetchNextPage, isFetching, hasNextPage])
  const observeBottom = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node || isFetching || isFetchNextPageError || !hasNextPage || manualLoad) return
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return
          observer.disconnect()
          loadMore()
        },
        { root: node.parentElement },
      )
      observer.observe(node)
      return () => observer.disconnect()
    },
    [isFetching, isFetchNextPageError, hasNextPage, loadMore, manualLoad],
  )

  const activeFilterCount = provider ? countActiveDiscoverFilters(provider, filters) : 0

  return {
    isPlatformsLoading,
    hasPlatformLoadError: platforms.hasPlatformLoadError,
    retryPlatformLoad: platforms.retryPlatformLoad,
    enabledProviders,
    provider,
    sort: activeSort,
    sortOptions,
    filters,
    activeFilterCount,
    searchInput,
    setSearchInput,
    keyword,
    noImageMode,
    isSettingsLoading: settingsQuery.isLoading,
    containerRef,
    items,
    observeBottom,
    manualLoad,
    lastPage: query.data?.pages.at(-1)?.page,
    loadMore,
    hasNextPage,
    isFetchNextPageError,
    isFetchingNextPage: query.isFetchingNextPage,
    isLoading: query.isLoading,
    isError: query.isError && !query.data,
    errorMessage: query.isError ? resolveErrorMessage(query.error) : '',
    refetch: query.refetch,
    handleProviderChange,
    handleApplyQuery,
    handleClearSearch,
    handleNoImageModeChange,
  }
}
