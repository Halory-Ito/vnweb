'use client'

import { useQuery } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { useGameImagePagination } from './use-game-image-pagination'
import { useInfiniteGameImages } from './use-infinite-game-images'
import { useEnabledPlatforms } from '@/hooks/use-enabled-platforms'
import {
  DEFAULT_GAME_IMAGE_SOURCE,
  GAME_IMAGE_SOURCES,
  GAME_IMAGE_TYPE_LABELS,
  type GameImageSource,
  type GameImageType,
} from '@/lib/game-image-sources'
import { getPlatformSettingsApi } from '@/lib/settings/platform-settings'
import { GAME_IMAGE_TYPE_TO_FEATURE_CATEGORY } from '@/lib/settings/platform-visibility'

import type { GameSearchImageItem, GameImageFilters } from '@/types'

/** 封装游戏图片多源检索与候选选中状态。 */
export function useGameImageSearch(imageType: GameImageType) {
  const pages = useGameImagePagination(imageType)
  return useImageSearchControls(imageType, pages)
}

export function useInfiniteGameImageSearch(imageType: GameImageType, open: boolean) {
  const pages = useInfiniteGameImages(imageType, open)
  return useImageSearchControls(imageType, pages)
}

function useImageSearchControls<P>(
  imageType: GameImageType,
  pages: Omit<ReturnType<typeof useGameImagePagination>, 'pagination' | 'search'> & {
    pagination: P
    search: (filters: Parameters<ReturnType<typeof useGameImagePagination>['search']>[0]) => void
  },
) {
  const {
    isPlatformEnabled,
    isLoading,
    isRefreshingVisibility,
    isVisibilityReady,
    refreshVisibility,
  } = useEnabledPlatforms()
  const isLoadingSources = isLoading || isRefreshingVisibility
  const { data: platformSettings } = useQuery({
    queryKey: ['platform-settings'],
    queryFn: getPlatformSettingsApi,
  })
  const availableSources = useMemo(() => {
    if (!isVisibilityReady || isLoadingSources) return []

    const category = GAME_IMAGE_TYPE_TO_FEATURE_CATEGORY[imageType]
    return GAME_IMAGE_SOURCES.filter(
      (item) => item.supportedTypes.includes(imageType) && isPlatformEnabled(item.id, category),
    )
  }, [imageType, isLoadingSources, isPlatformEnabled, isVisibilityReady])
  const [source, setSource] = useState<GameImageSource>(DEFAULT_GAME_IMAGE_SOURCE)
  const activeSource: GameImageSource | '' = availableSources.some((item) => item.id === source)
    ? source
    : (availableSources[0]?.id ?? '')
  const [keyword, setKeyword] = useState('')
  const [nsfwOverride, setNsfwOverride] = useState<{ source: GameImageSource; enabled: boolean }>()
  const [selectedImage, setSelectedImage] = useState<GameSearchImageItem>()
  const { isSearching, images, matchedGameName, pagination, reset, search } = pages

  const defaultNsfw =
    activeSource === 'yandere' ||
    activeSource === 'konachan' ||
    activeSource === 'danbooru' ||
    activeSource === 'gelbooru' ||
    activeSource === 'wallhaven'
      ? Boolean(platformSettings?.[activeSource]?.allowNsfw)
      : false
  const includeNsfw = nsfwOverride?.source === activeSource ? nsfwOverride.enabled : defaultNsfw

  const setIncludeNsfw = useCallback(
    (enabled: boolean) => {
      if (!activeSource || enabled === includeNsfw) return
      setNsfwOverride({ source: activeSource, enabled })
      reset()
      setSelectedImage(undefined)
    },
    [activeSource, includeNsfw, reset],
  )

  const prepareSearch = useCallback(
    (initialKeyword: string) => {
      void refreshVisibility()
      setKeyword(initialKeyword)
      setNsfwOverride(undefined)
      reset()
      setSelectedImage(undefined)
    },
    [refreshVisibility, reset],
  )

  const handleSourceChange = useCallback(
    (nextSource: GameImageSource) => {
      if (!availableSources.some((item) => item.id === nextSource)) return
      setSource(nextSource)
      setNsfwOverride(undefined)
      reset()
      setSelectedImage(undefined)
    },
    [availableSources, reset],
  )

  const handleSearch = useCallback(
    async (targetType: GameImageType, filters?: GameImageFilters) => {
      if (isSearching || isLoadingSources || !isVisibilityReady) return
      if (!activeSource) {
        toast.error(`请先在「设置 → 平台」开启支持${GAME_IMAGE_TYPE_LABELS[targetType]}的数据源`)
        return
      }
      const trimmed = keyword.trim()
      if (!trimmed) {
        toast.error('请输入名称或 id')
        return
      }

      setSelectedImage(undefined)
      await search({
        source: activeSource,
        keyword: trimmed,
        imageType: targetType,
        includeNsfw,
        filters:
          filters?.order === 'random'
            ? {
                ...filters,
                seed: crypto
                  .getRandomValues(new Uint32Array(1))[0]
                  .toString(16)
                  .padStart(6, '0')
                  .slice(-6),
              }
            : filters,
      })
    },
    [activeSource, includeNsfw, isLoadingSources, isSearching, isVisibilityReady, keyword, search],
  )

  return {
    availableSources,
    isLoadingSources,
    hasSourceSettingsError: !isLoadingSources && !isVisibilityReady,
    source: activeSource,
    keyword,
    setKeyword,
    includeNsfw,
    setIncludeNsfw,
    isSearching,
    matchedGameName,
    images,
    pagination,
    selectedImage,
    setSelectedImage,
    prepareSearch,
    handleSourceChange,
    handleSearch,
  }
}
