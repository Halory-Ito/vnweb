'use client'

import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import { updateAppSettingsApi, type AppSettingsResponse } from '@/lib/settings/app-settings'
import {
  areAllowedIpsEqual,
  formatAllowedIpsForInput,
  parseAllowedIpsInput,
} from '@/lib/settings/ip-allowlist'

function getErrorMessage(error: unknown, fallback: string): string {
  const err = error as { response?: { data?: { error?: string } }; message?: string }
  return err.response?.data?.error || err.message || fallback
}

type UseAppAllowedIpsEditorOptions = {
  savedAllowedIps: string[]
  onSettingsUpdated: (response: AppSettingsResponse) => void
}

export function useAppAllowedIpsEditor({
  savedAllowedIps,
  onSettingsUpdated,
}: UseAppAllowedIpsEditorOptions) {
  const [draft, setDraft] = useState<string | null>(null)

  const allowedIpsInput = draft ?? formatAllowedIpsForInput(savedAllowedIps)

  const saveMutation = useMutation({
    mutationFn: (allowedIps: string[]) => updateAppSettingsApi({ allowedIps }),
    onSuccess: (response) => {
      setDraft(null)
      onSettingsUpdated(response)
      toast.success(
        response.data.allowedIps.length === 0 ? '已恢复允许所有 IP 访问' : '允许访问的 IP 已保存',
      )
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, '保存允许访问的 IP 失败'))
    },
  })

  const handleSaveAllowedIps = () => {
    const parsed = parseAllowedIpsInput(allowedIpsInput)
    if (!parsed.ok) {
      toast.error(parsed.error)
      return
    }
    saveMutation.mutate(parsed.value)
  }

  const handleResetAllowedIps = () => {
    setDraft(null)
    if (savedAllowedIps.length === 0) return
    saveMutation.mutate([])
  }

  let hasAllowedIpsChanges = false
  if (draft !== null) {
    const parsed = parseAllowedIpsInput(draft)
    hasAllowedIpsChanges = !parsed.ok || !areAllowedIpsEqual(parsed.value, savedAllowedIps)
  }

  const trimmedDraft = draft?.trim() ?? ''
  const hasCustomAllowedIps =
    savedAllowedIps.length > 0 || (draft !== null && trimmedDraft !== '' && trimmedDraft !== '*')

  return {
    allowedIpsInput,
    setDraft,
    hasAllowedIpsChanges,
    hasCustomAllowedIps,
    isSaving: saveMutation.isPending,
    handleSaveAllowedIps,
    handleResetAllowedIps,
  }
}
