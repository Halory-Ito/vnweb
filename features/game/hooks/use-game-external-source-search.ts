'use client'

import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { EXTERNAL_SOURCE_PROVIDERS } from './use-game-basic-info-form'
import { searchGameByNameApi } from '@/features/game/import-api'

const PAGE_SIZE = 6

type UseGameExternalSourceSearchParams = {
  open: boolean
  initialKeyword: string
  existingProviders: string[]
}

export function useGameExternalSourceSearch({
  open,
  initialKeyword,
  existingProviders,
}: UseGameExternalSourceSearchParams) {
  const defaultProvider = useMemo(() => {
    const used = new Set(existingProviders)
    return (
      EXTERNAL_SOURCE_PROVIDERS.find((item) => !used.has(item.value))?.value ??
      EXTERNAL_SOURCE_PROVIDERS[0].value
    )
  }, [existingProviders])

  const [provider, setProviderState] = useState<string>(defaultProvider)
  const [keyword, setKeyword] = useState(initialKeyword)
  const [manualId, setManualId] = useState('')
  const [request, setRequest] = useState<{ provider: string; keyword: string; page: number }>({
    provider: defaultProvider,
    keyword: initialKeyword.trim(),
    page: 0,
  })

  const results = useQuery({
    queryKey: ['game-external-source-search', request.provider, request.keyword, request.page],
    queryFn: () =>
      searchGameByNameApi(request.keyword, request.provider, request.page * PAGE_SIZE, PAGE_SIZE),
    enabled: open && Boolean(request.keyword),
    staleTime: 2 * 60 * 1000,
    retry: 1,
  })

  const setProvider = (nextProvider: string) => {
    setProviderState(nextProvider)
    setManualId('')
    const trimmed = keyword.trim()
    setRequest({
      provider: nextProvider,
      keyword: trimmed,
      page: 0,
    })
  }

  const search = () => {
    const trimmed = keyword.trim()
    if (!trimmed) return
    if (request.provider === provider && request.keyword === trimmed && request.page === 0) {
      void results.refetch()
      return
    }
    setRequest({ provider, keyword: trimmed, page: 0 })
  }

  const total = results.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return {
    provider,
    setProvider,
    keyword,
    setKeyword,
    manualId,
    setManualId,
    results,
    page: request.page,
    totalPages,
    hasSearched: Boolean(request.keyword),
    hasPrevious: request.page > 0,
    hasNext: (request.page + 1) * PAGE_SIZE < total,
    search,
    changePage: (offset: number) =>
      setRequest((prev) => ({ ...prev, page: Math.max(0, prev.page + offset) })),
  }
}
