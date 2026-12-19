'use client'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

import { EMPTY_PV_FILTERS, EMPTY_PV_METADATA, getPvCategoryName } from '../lib/pv-library'
import { readPvDuration } from '../lib/read-pv-duration'
import { uploadPvCover } from '../pv-api'
import { usePvPages } from './use-pv-pages'
import { createPvManageItem, deletePvManageItem, updatePvManageItem } from '@/api'
import { gameOptionsQuery } from '@/lib/game-library-queries'

import type { PvCategoryFilter, PvFilterKey, PvFilters } from '../lib/pv-library'
import type { PvFormState, PvItem } from '../types'

const DEFAULT_FORM: PvFormState = { gameId: '', name: '', url: '', metadata: EMPTY_PV_METADATA }

export function usePvManage() {
  const queryClient = useQueryClient()
  const uploadCover = useMutation({ mutationFn: uploadPvCover, gcTime: 0 })
  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState<PvCategoryFilter>(null)
  const [filters, setFilters] = useState<PvFilters>(EMPTY_PV_FILTERS)
  const [creating, setCreating] = useState(false)
  const [activeId, setActiveId] = useState<number | null>(null)
  const [editingPreview, setEditingPreview] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<PvItem | null>(null)
  const [form, setForm] = useState(DEFAULT_FORM)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { data: gameCards } = useQuery({
    ...gameOptionsQuery,
    enabled: creating || editingPreview,
  })
  const pages = usePvPages(keyword, category, filters)
  const activeItem = pages.items.find((item) => item.id === activeId) ?? null
  const activeFilterCount =
    Object.values(filters).filter(Boolean).length + Number(pages.category !== null)
  const gameOptions = useMemo(
    () => gameCards?.map((game) => ({ id: String(game.id), label: game.title })) ?? [],
    [gameCards],
  )

  function updateKeyword(value: string) {
    setKeyword(value)
  }

  function updateCategory(value: PvCategoryFilter) {
    setCategory(value)
  }

  function updateFilter(key: PvFilterKey, value: string) {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  function resetFilters() {
    setCategory(null)
    setFilters(EMPTY_PV_FILTERS)
  }

  function openCreate() {
    setForm(DEFAULT_FORM)
    setCreating(true)
  }

  function openPreview(item: PvItem, startEditing = false) {
    setForm({
      gameId: String(item.gameId),
      name: item.name,
      url: item.url,
      metadata: {
        ...(item.metadata ?? EMPTY_PV_METADATA),
        category: getPvCategoryName(item.metadata?.category),
      },
    })
    setEditingPreview(startEditing)
    setActiveId(item.id)
  }

  function updateUrl(url: string) {
    setForm((current) => ({
      ...current,
      url,
      metadata:
        current.url && current.url !== url
          ? { ...current.metadata, publishedAt: '', uploader: '', year: '' }
          : current.metadata,
    }))
  }

  function fillDuration(duration: number) {
    setForm((current) =>
      current.url === activeItem?.url && !current.metadata.duration
        ? { ...current, metadata: { ...current.metadata, duration } }
        : current,
    )
  }

  function invalidatePvQueries() {
    return Promise.all(
      ['pv-manage', 'game-pvs', 'game'].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }),
      ),
    )
  }

  async function save(uploadedUrl?: string) {
    const gameId = Number(form.gameId)
    const name = form.name.trim()
    const url = uploadedUrl || form.url.trim()

    if (!Number.isInteger(gameId) || gameId <= 0) {
      toast.error('请选择游戏')
      return
    }
    if (!name || !url) {
      toast.error('PV 名称和链接不能为空')
      return
    }

    setIsSubmitting(true)
    try {
      const metadata =
        !activeItem && form.metadata.duration === null
          ? { ...form.metadata, duration: await readPvDuration(url) }
          : form.metadata
      const cover = form.coverFile ? await uploadCover.mutateAsync(form.coverFile) : metadata.cover
      const payload = { gameId, name, url, metadata: { ...metadata, cover } }
      if (activeItem) {
        await updatePvManageItem(activeItem.id, payload)
        setActiveId(null)
      } else {
        await createPvManageItem(payload)
        setCreating(false)
      }
      await invalidatePvQueries()
      toast.success(activeItem ? 'PV 已更新' : 'PV 已创建')
    } catch (error) {
      const failure = error as { response?: { data?: { error?: string } } }
      toast.error(failure.response?.data?.error || '保存 PV 失败')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function remove() {
    if (!pendingDelete) return

    setIsSubmitting(true)
    try {
      await deletePvManageItem(pendingDelete.id)
      if (activeId === pendingDelete.id) setActiveId(null)
      setPendingDelete(null)
      await invalidatePvQueries()
      toast.success('PV 已删除')
    } catch (error) {
      const failure = error as { response?: { data?: { error?: string } } }
      toast.error(failure.response?.data?.error || '删除 PV 失败')
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    keyword,
    ...pages,
    filters,
    activeFilterCount,
    updateKeyword,
    updateCategory,
    updateFilter,
    resetFilters,
    activeItem,
    editingPreview,
    setEditingPreview,
    openPreview,
    closePreview: () => {
      setActiveId(null)
      setEditingPreview(false)
    },
    creating,
    openCreate,
    setCreating,
    form,
    setForm,
    gameOptions,
    isSubmitting,
    updateUrl,
    save,
    fillDuration,
    pendingDelete,
    setPendingDelete,
    remove,
  }
}
