'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'

import { createCharacterApi, updateCharacterApi } from '@/features/character/character-api'
import {
  characterToFormState,
  createEmptyCharacterForm,
  formStateToPayload,
  getCharacterErrorMessage,
  type CharacterFormState,
} from '@/features/character/lib/character-format'

import type { CharacterRecord } from '@/types/character'

type UseCharacterFormOptions = {
  defaultGameId?: number
  editingCharacter: CharacterRecord | null
  onSuccess?: (targetGameId: number) => Promise<void> | void
  onClose: () => void
}

export function useCharacterForm({
  defaultGameId,
  editingCharacter,
  onSuccess,
  onClose,
}: UseCharacterFormOptions) {
  const queryClient = useQueryClient()
  const isEdit = Boolean(editingCharacter)

  const [form, setForm] = useState<CharacterFormState>(() =>
    editingCharacter
      ? characterToFormState(editingCharacter)
      : createEmptyCharacterForm(defaultGameId ? String(defaultGameId) : ''),
  )
  const [isSubmitting, setIsSubmitting] = useState(false)

  const updateField = useCallback(
    <K extends keyof CharacterFormState>(key: K, value: CharacterFormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }))
    },
    [],
  )

  const submit = useCallback(async () => {
    const trimmedName = form.name.trim()
    if (!trimmedName) {
      toast.error('请输入角色名称')
      return
    }

    const targetGameId = editingCharacter ? editingCharacter.gameId : Number(form.gameId)
    if (!Number.isInteger(targetGameId) || targetGameId <= 0) {
      toast.error('请选择所属游戏')
      return
    }

    const payload = formStateToPayload(form)
    setIsSubmitting(true)
    try {
      if (editingCharacter) {
        await updateCharacterApi(editingCharacter.id, payload)
      } else {
        await createCharacterApi({
          gameId: targetGameId,
          ...payload,
        })
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['character-folders'] }),
        queryClient.invalidateQueries({ queryKey: ['character-folder', targetGameId] }),
        queryClient.invalidateQueries({ queryKey: ['game-characters', targetGameId] }),
        queryClient.invalidateQueries({ queryKey: ['vndb-character'] }),
      ])

      await onSuccess?.(targetGameId)
      onClose()
      toast.success(editingCharacter ? '角色信息已更新' : '已添加角色')
    } catch (error) {
      toast.error(
        getCharacterErrorMessage(error, editingCharacter ? '更新角色失败' : '添加角色失败'),
      )
    } finally {
      setIsSubmitting(false)
    }
  }, [editingCharacter, form, onClose, onSuccess, queryClient])

  return {
    form,
    isEdit,
    isSubmitting,
    updateField,
    submit,
  }
}
