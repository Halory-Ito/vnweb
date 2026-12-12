'use client'

import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { EXTERNAL_SOURCE_PROVIDERS } from './use-game-basic-info-form'
import { searchGameByNameApi } from '@/features/game/import-api'
import { useMetadataProviders } from '@/hooks/use-metadata-providers'

const PAGE_SIZE = 6

type UseGameExternalSourceSearchParams = {
  open: boolean
  initialKeyword: string
  existingProviders: string[]
}

export function useExternalProviders() {
  const { enabledProviders, isLoading } = useMetadataProviders()
  return useMemo(
    () =>
      isLoading
        ? []
        : EXTERNAL_SOURCE_PROVIDERS.filter(
            (item) => item.value === 'hltb' || enabledProviders.some((p) => p.value === item.value),
          ),
    [enabledProviders, isLoading],
  )
}

export function useGameExternalSourceSearch({
  open,
  initialKeyword,
  existingProviders,
}: UseGameExternalSourceSearchParams) {
  const providers = useExternalProviders()
  const defaultProvider = useMemo(() => {
    const used = new Set(existingProviders)
    return providers.find((item) => !used.has(item.value))?.value ?? providers[0]?.value ?? ''
  }, [existingProviders, providers])

  const [selected, setProviderState] = useState<string>(defaultProvider)
  const provider = providers.some((p) => p.value === selected) ? selected : defaultProvider
  const [keyword, setKeyword] = useState(initialKeyword)
  const [manualId, setManualId] = useState('')
  const [pending, setRequest] = useState<{ provider: string; keyword: string; page: number }>({
    provider: defaultProvider,
    keyword: initialKeyword.trim(),
    page: 0,
  })

  const request =
    pending.provider === provider ? pending : { provider, keyword: initialKeyword.trim(), page: 0 }
  const results = useQuery({
    queryKey: ['game-external-source-search', request.provider, request.keyword, request.page],
    queryFn: () =>
      searchGameByNameApi(request.keyword, request.provider, request.page * PAGE_SIZE, PAGE_SIZE),
    enabled: open && !!provider && Boolean(request.keyword),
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
    if (!provider || !trimmed) return
    if (request.provider === provider && request.keyword === trimmed && request.page === 0) {
      void results.refetch()
      return
    }
    setRequest({ provider, keyword: trimmed, page: 0 })
  }

  const total = results.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return {
    providers,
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
      setRequest({ ...request, page: Math.max(0, request.page + offset) }),
  }
}
