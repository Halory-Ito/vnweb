'use client'

import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import {
  updateAppSettingsApi,
  type AppSettingsPatch,
  type AppSettingsResponse,
} from '@/lib/settings/app-settings'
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
  savedBlockedIps: string[]
  onSettingsUpdated: (response: AppSettingsResponse) => void
}

export function useAppAllowedIpsEditor({
  savedAllowedIps,
  savedBlockedIps,
  onSettingsUpdated,
}: UseAppAllowedIpsEditorOptions) {
  const [draft, setDraft] = useState<string | null>(null)

  const allowAllMachines = savedAllowedIps.includes('*')
  const listKey = allowAllMachines ? 'blockedIps' : 'allowedIps'
  const savedRules = allowAllMachines ? savedBlockedIps : savedAllowedIps
  const rulesInput = draft ?? formatAllowedIpsForInput(savedRules)

  const saveMutation = useMutation({
    mutationFn: (patch: AppSettingsPatch) => updateAppSettingsApi(patch),
    onSuccess: (response, patch) => {
      setDraft(null)
      onSettingsUpdated(response)
      const isBlacklist = response.data.allowedIps.includes('*')
      const listName = isBlacklist ? 'IP 黑名单' : 'IP 白名单'
      toast.success(
        patch.allowAllMachines === undefined ? `${listName}已保存` : `已启用${listName}`,
      )
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, '保存访问设置失败'))
    },
  })

  const handleToggleAllowAllMachines = (checked: boolean) => {
    if (!saveMutation.isPending && checked !== allowAllMachines) {
      saveMutation.mutate({ allowAllMachines: checked })
    }
  }

  const handleSaveRules = () => {
    const parsed = parseAllowedIpsInput(rulesInput)
    if (!parsed.ok) {
      toast.error(parsed.error)
      return
    }
    if (parsed.value.includes('*')) {
      toast.error('IP 名单中不能单独使用 *')
      return
    }
    saveMutation.mutate({ [listKey]: parsed.value })
  }

  const handleResetRules = () => {
    setDraft(null)
    if (savedRules.length === 0) return
    saveMutation.mutate({ [listKey]: [] })
  }

  let hasRuleChanges = false
  if (draft !== null) {
    const parsed = parseAllowedIpsInput(draft)
    hasRuleChanges = !parsed.ok || !areAllowedIpsEqual(parsed.value, savedRules)
  }

  const hasCustomRules = savedRules.length > 0 || Boolean(draft?.trim())

  return {
    allowAllMachines,
    handleToggleAllowAllMachines,
    rulesInput,
    setDraft,
    hasRuleChanges,
    hasCustomRules,
    isSaving: saveMutation.isPending,
    handleSaveRules,
    handleResetRules,
  }
}
