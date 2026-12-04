import { useQuery } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { searchGameImages } from '@/api'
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

import type { GameSearchImageItem } from '@/types'

/** 封装游戏图片多源检索与候选选中状态。 */
export function useGameImageSearch(imageType: GameImageType) {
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
  const [isSearching, setIsSearching] = useState(false)
  const [matchedGameName, setMatchedGameName] = useState('')
  const [images, setImages] = useState<GameSearchImageItem[]>([])
  const [selectedUrl, setSelectedUrl] = useState('')

  const defaultNsfw =
    activeSource === 'yandere' ||
    activeSource === 'konachan' ||
    activeSource === 'danbooru' ||
    activeSource === 'gelbooru' ||
    activeSource === 'wallhaven'
      ? Boolean(platformSettings?.[activeSource]?.allowNsfw)
      : false
  const includeNsfw = nsfwOverride?.source === activeSource ? nsfwOverride.enabled : defaultNsfw

  function setIncludeNsfw(enabled: boolean) {
    if (activeSource) setNsfwOverride({ source: activeSource, enabled })
  }

  const prepareSearch = useCallback(
    (initialKeyword: string) => {
      void refreshVisibility()
      setKeyword(initialKeyword)
      setNsfwOverride(undefined)
      setMatchedGameName('')
      setImages([])
      setSelectedUrl('')
    },
    [refreshVisibility],
  )

  const handleSourceChange = useCallback(
    (nextSource: GameImageSource) => {
      if (!availableSources.some((item) => item.id === nextSource)) return
      setSource(nextSource)
      setNsfwOverride(undefined)
      setMatchedGameName('')
      setImages([])
      setSelectedUrl('')
    },
    [availableSources],
  )

  const handleSearch = useCallback(
    async (targetType: GameImageType) => {
      if (isLoadingSources || !isVisibilityReady) return
      if (!activeSource) {
        toast.error(`请先在「设置 → 平台」开启支持${GAME_IMAGE_TYPE_LABELS[targetType]}的数据源`)
        return
      }
      const trimmed = keyword.trim()
      if (!trimmed) {
        toast.error('请输入名称或 id')
        return
      }

      setIsSearching(true)
      try {
        const response = await searchGameImages({
          source: activeSource,
          keyword: trimmed,
          imageType: targetType,
          includeNsfw,
        })

        const items = response.data.items || []
        setMatchedGameName(response.data.game?.name || '')
        setImages(items)
        setSelectedUrl('')

        if (items.length === 0) {
          toast.error('未搜索到图片')
        }
      } catch (error) {
        const err = error as {
          response?: { data?: { error?: string } }
          message?: string
        }
        toast.error(err.response?.data?.error || err.message || '搜索图片失败')
      } finally {
        setIsSearching(false)
      }
    },
    [activeSource, includeNsfw, isLoadingSources, isVisibilityReady, keyword],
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
    selectedUrl,
    setSelectedUrl,
    prepareSearch,
    handleSourceChange,
    handleSearch,
  }
}
