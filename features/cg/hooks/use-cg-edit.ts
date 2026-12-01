'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'

import { updateCgApi } from '@/features/cg/cg-api'
import {
  cgToEditFormState,
  getCgErrorMessage,
  type CgEditFormState,
} from '@/features/cg/lib/cg-format'

import type { CgRecord } from '@/types/cg'

type UseCgEditOptions = {
  cg: CgRecord
  onSuccess?: () => Promise<void> | void
  onClose: () => void
}

export function useCgEdit({ cg, onSuccess, onClose }: UseCgEditOptions) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<CgEditFormState>(() => cgToEditFormState(cg))
  const [isSubmitting, setIsSubmitting] = useState(false)

  const updateField = useCallback(
    <K extends keyof CgEditFormState>(key: K, value: CgEditFormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }))
    },
    [],
  )

  const submit = useCallback(async () => {
    const trimmedUrl = form.url.trim()
    if (!trimmedUrl) {
      toast.error('请输入图片地址')
      return
    }

    const parsedOrder = Number(form.sortOrder.trim())
    const sortOrder = Number.isFinite(parsedOrder) ? Math.trunc(parsedOrder) : 0

    setIsSubmitting(true)
    try {
      await updateCgApi(cg.id, {
        name: form.name.trim(),
        url: trimmedUrl,
        thumbnail: form.thumbnail.trim(),
        category: form.category.trim(),
        source: form.source.trim(),
        description: form.description.trim(),
        sortOrder,
      })

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['cg-folders'] }),
        queryClient.invalidateQueries({ queryKey: ['cg-folder', cg.gameId] }),
        queryClient.invalidateQueries({ queryKey: ['game-cgs', cg.gameId] }),
      ])

      await onSuccess?.()
      onClose()
      toast.success('CG 信息已更新')
    } catch (error) {
      toast.error(getCgErrorMessage(error, '更新 CG 失败'))
    } finally {
      setIsSubmitting(false)
    }
  }, [cg.gameId, cg.id, form, onClose, onSuccess, queryClient])

  return {
    form,
    isSubmitting,
    updateField,
    submit,
  }
}
