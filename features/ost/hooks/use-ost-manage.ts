'use client'

import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { useSetAtom } from 'jotai'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'

import {
  createOstManageAlbums,
  deleteOstManageItem,
  getOstManageListPage,
  updateOstManageItem,
} from '@/api'
import { bgAtom } from '@/atom/global'
import { useDebounce } from '@/hooks/use-debounce'
import { api } from '@/lib/request-utils'
import {
  getCurrentDeviceBackgroundImage,
  readBackgroundSettings,
} from '@/lib/settings/background-settings'

import type { OstFormSubmission } from './use-ost-form'
import type { OstItem } from '@/features/ost/types'
import type { OstManageItem } from '@/types'

const transformItems = (items: OstManageItem[]): OstItem[] =>
  items.map((item) => ({
    id: item.id,
    gameId: item.gameId,
    name: item.name,
    cover: item.cover,
    resource: item.resource,
    createdAt: item.createdAt ?? undefined,
    updatedAt: item.updatedAt ?? undefined,
    gameName: item.gameName,
    gameNameCn: item.gameNameCn,
  }))

const getDefaultSettingsBg = () => {
  const settings = readBackgroundSettings()
  const deviceCustom = getCurrentDeviceBackgroundImage(settings)
  if (settings.customBackgroundEnabled && deviceCustom) {
    return deviceCustom
  }
  return settings.lastGameBackgroundImage
}

const RECORDS_PER_TIER_QUERIES = [
  ['(min-width: 1536px)', 10],
  ['(min-width: 1280px)', 8],
  ['(min-width: 1024px)', 7],
  ['(min-width: 768px)', 6],
  ['(min-width: 480px)', 5],
] as const
const DEFAULT_RECORDS_PER_TIER = 4

function getDefaultRecordsPerTierSnapshot(): number {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return DEFAULT_RECORDS_PER_TIER
  }
  for (const [query, count] of RECORDS_PER_TIER_QUERIES) {
    if (window.matchMedia(query).matches) return count
  }
  return DEFAULT_RECORDS_PER_TIER
}

function getServerDefaultRecordsPerTierSnapshot(): number {
  return 8
}

function subscribeDefaultRecordsPerTier(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {}
  }

  const mediaQueries = RECORDS_PER_TIER_QUERIES.map(([query]) => window.matchMedia(query))
  for (const mql of mediaQueries) {
    mql.addEventListener('change', onStoreChange)
  }
  return () => {
    for (const mql of mediaQueries) {
      mql.removeEventListener('change', onStoreChange)
    }
  }
}

export function useOstManage() {
  const queryClient = useQueryClient()
  const setBg = useSetAtom(bgAtom)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<OstItem | null>(null)
  const [editingItem, setEditingItem] = useState<OstItem | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(() => {
    if (typeof window === 'undefined') return null
    const saved = window.sessionStorage.getItem('ost-last-selected-id')
    if (!saved) return null
    window.sessionStorage.removeItem('ost-last-selected-id')
    const parsed = Number(saved)
    return Number.isFinite(parsed) ? parsed : null
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [keywordInput, setKeywordInputState] = useState('')
  const keyword = useDebounce(keywordInput.trim(), 300)
  const defaultRecordsPerTier = useSyncExternalStore(
    subscribeDefaultRecordsPerTier,
    getDefaultRecordsPerTierSnapshot,
    getServerDefaultRecordsPerTierSnapshot,
  )
  const recordsPerTier = defaultRecordsPerTier
  const pageSize = recordsPerTier * 2
  const scrollRef = useRef<HTMLDivElement>(null)

  const query = useInfiniteQuery({
    queryKey: ['ost-manage', keyword, pageSize],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getOstManageListPage({ keyword, page: pageParam, pageSize }, signal),
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
  })
  const isLoading = query.isLoading
  const isRefetching = query.isRefetching && !query.isFetchingNextPage

  useEffect(() => {
    const syncCovers = async () => {
      try {
        await api.patch('/ost')
      } catch {
        // 静默失败，不打扰用户
      }
    }
    void syncCovers()
  }, [])

  const items = useMemo(
    () => transformItems(query.data?.pages.flatMap((page) => page.items) ?? []),
    [query.data],
  )
  const total = query.data?.pages[0]?.total ?? 0
  const tierCount = Math.max(1, Math.ceil(items.length / recordsPerTier) || 1)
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
        { root: scrollRef.current, rootMargin: '0px 0px 160px' },
      )
      observer.observe(node)
      return () => observer.disconnect()
    },
    [hasNextPage, isFetchNextPageError, isFetching, loadMore],
  )

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) ?? null,
    [items, selectedId],
  )

  // 选中唱片变化时同步全局背景为唱片封面；离开页面时恢复系统设置背景
  useEffect(() => {
    if (selectedItem?.cover) {
      setBg(selectedItem.cover)
    } else {
      setBg(getDefaultSettingsBg())
    }
  }, [selectedItem?.cover, setBg])

  useEffect(() => {
    return () => {
      setBg(getDefaultSettingsBg())
    }
  }, [setBg])

  const selectItem = useCallback((item: OstItem) => {
    setSelectedId(item.id)
  }, [])

  const setKeywordInput = useCallback((value: string) => {
    setKeywordInputState(value)
  }, [])

  const openCreateDialog = useCallback(() => {
    setEditingItem(null)
    setDialogOpen(true)
  }, [])

  const openEditDialog = useCallback((item: OstItem) => {
    setEditingItem(item)
    setDialogOpen(true)
  }, [])

  const handleDialogOpenChange = useCallback((open: boolean) => {
    setDialogOpen(open)
    if (!open) {
      setEditingItem(null)
    }
  }, [])

  const handleSubmit = useCallback(
    async (data: OstFormSubmission) => {
      if (!Number.isInteger(data.gameId) || data.gameId < 0) {
        toast.error('请选择有效的关联游戏')
        return
      }
      const progressToastId = toast.loading('正在保存 OST...', { duration: 30000 })

      setIsSubmitting(true)
      try {
        if ('albums' in data) {
          await createOstManageAlbums(data)
          toast.success(`已添加 ${data.albums.length} 张 OST 专辑`, { id: progressToastId })
        } else if (editingItem) {
          await updateOstManageItem(editingItem.id, data)
          toast.success('OST 已更新', { id: progressToastId })
        }

        setDialogOpen(false)
        setEditingItem(null)
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['ost-manage'] }),
          queryClient.invalidateQueries({ queryKey: ['ost-song-catalog'] }),
        ])
      } catch (error) {
        const err = error as { response?: { data?: { error?: string } }; message?: string }
        toast.error(err.response?.data?.error || err.message || '保存 OST 失败', {
          id: progressToastId,
        })
      } finally {
        setIsSubmitting(false)
      }
    },
    [editingItem, queryClient],
  )

  const handleDelete = useCallback(async () => {
    if (!pendingDelete) return
    setIsSubmitting(true)
    try {
      await deleteOstManageItem(pendingDelete.id)
      toast.success('OST 已删除')
      setPendingDelete(null)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['ost-manage'] }),
        queryClient.invalidateQueries({ queryKey: ['ost-song-catalog'] }),
      ])
    } catch (error) {
      const err = error as { response?: { data?: { error?: string } }; message?: string }
      toast.error(err.response?.data?.error || err.message || '删除 OST 失败')
    } finally {
      setIsSubmitting(false)
    }
  }, [pendingDelete, queryClient])

  return {
    keywordInput,
    setKeywordInput,
    recordsPerTier,
    tierCount,
    total,
    items,
    scrollRef,
    bottomRef,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    loadMore,
    selectedItem,
    selectItem,
    isLoading,
    isRefetching,
    dialogOpen,
    editingItem,
    pendingDelete,
    setPendingDelete,
    isSubmitting,
    openCreateDialog,
    openEditDialog,
    handleDialogOpenChange,
    handleSubmit,
    handleDelete,
  }
}
