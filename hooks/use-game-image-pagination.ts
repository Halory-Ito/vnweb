'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { searchGameImages } from '@/api'

import type { GameImageType } from '@/lib/game-image-sources'
import type { GameImageSearchPage, GameImageSearchResult } from '@/types'

const PAGE_CONFIG_BY_TYPE: Record<GameImageType, { defaultSize: number; options: string[] }> = {
  cover: { defaultSize: 12, options: ['12', '24', '36'] },
  bg: { defaultSize: 9, options: ['9', '18', '27'] },
  icon: { defaultSize: 15, options: ['15', '30'] },
  logo: { defaultSize: 8, options: ['8', '16', '24'] },
}

type SearchFilters = Omit<Parameters<typeof searchGameImages>[0], 'pagination'>
type SearchPage = {
  filters: SearchFilters
  pagination: GameImageSearchPage
  result: GameImageSearchResult
}
const EMPTY_IMAGES: GameImageSearchResult['items'] = []

export function useGameImagePagination(imageType: GameImageType) {
  const queryClient = useQueryClient()
  const requestId = useRef(0)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState<SearchPage>()
  const [isSearching, setIsSearching] = useState(false)
  const activePage = page?.filters.imageType === imageType ? page : undefined
  const { defaultSize, options } = PAGE_CONFIG_BY_TYPE[imageType]
  const total = activePage?.result.total ?? 0
  const pageSize = activePage?.pagination.pageSize ?? defaultSize
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  const reset = useCallback(() => {
    requestId.current += 1
    setPage(undefined)
    setIsSearching(false)
  }, [])

  const loadPage = useCallback(
    async (filters: SearchFilters, pagination: GameImageSearchPage, newSearch = false) => {
      const id = ++requestId.current
      const queryKey = ['game-image-search', filters]
      if (newSearch) {
        setPage(undefined)
        void queryClient.invalidateQueries({ queryKey, refetchType: 'none' })
      }
      setIsSearching(true)
      try {
        const fetchPage = (requested: GameImageSearchPage) =>
          queryClient.fetchQuery({
            queryKey: [...queryKey, requested],
            queryFn: async () =>
              (await searchGameImages({ ...filters, pagination: requested })).data,
            staleTime: newSearch ? 0 : 30_000,
          })
        let result = await fetchPage(pagination)
        if (requestId.current !== id) return

        const lastPage = Math.max(1, Math.ceil(result.total / pagination.pageSize))
        if (pagination.page > lastPage) {
          pagination = { ...pagination, page: lastPage }
          if (result.total > 0) result = await fetchPage(pagination)
        }
        if (requestId.current !== id) return
        setPage({ filters, pagination, result })
        if (newSearch && result.total === 0) toast.error('未搜索到图片')
      } catch (error) {
        if (requestId.current !== id) return
        const err = error as { response?: { data?: { error?: string } }; message?: string }
        toast.error(err.response?.data?.error || err.message || '搜索图片失败')
      } finally {
        if (requestId.current === id) setIsSearching(false)
      }
    },
    [queryClient],
  )

  useEffect(() => {
    if (activePage) scrollRef.current?.scrollTo({ top: 0, behavior: 'instant' })
  }, [activePage])

  const search = useCallback(
    (filters: SearchFilters) => loadPage(filters, { page: 1, pageSize }, true),
    [loadPage, pageSize],
  )

  return {
    isSearching,
    images: activePage?.result.items ?? EMPTY_IMAGES,
    matchedGameName: activePage?.result.game?.name ?? '',
    reset,
    search,
    pagination: {
      page: activePage?.pagination.page ?? 1,
      pageSize,
      pageSizeOptions: options,
      total,
      totalPages,
      scrollRef,
      changePage: (nextPage: number) => {
        if (
          !activePage ||
          isSearching ||
          nextPage < 1 ||
          nextPage > totalPages ||
          nextPage === activePage.pagination.page
        )
          return
        void loadPage(activePage.filters, { page: nextPage, pageSize })
      },
      changePageSize: (nextPageSize: number) => {
        if (!activePage || isSearching || nextPageSize === pageSize) return
        void loadPage(activePage.filters, { page: 1, pageSize: nextPageSize })
      },
    },
  }
}

export type GameImagePagination = ReturnType<typeof useGameImagePagination>['pagination']
