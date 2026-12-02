'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useSpoilerProtection } from '@/hooks/use-app-settings'
import {
  normalizeAppSettings,
  updateAppSettingsApi,
  writeSpoilerProtection,
  type AppSettingsResponse,
} from '@/lib/settings/app-settings'

function getErrorMessage(error: unknown, fallback: string): string {
  const err = error as { response?: { data?: { error?: string } }; message?: string }
  return err.response?.data?.error || err.message || fallback
}

export function useSpoilerProtectionEditor() {
  const queryClient = useQueryClient()
  const enabled = useSpoilerProtection()

  const mutation = useMutation({
    mutationFn: (spoilerProtection: boolean) => updateAppSettingsApi({ spoilerProtection }),
    onSuccess: (response) => {
      const normalized = normalizeAppSettings(response.data)
      queryClient.setQueryData<AppSettingsResponse>(['app-settings'], {
        data: normalized,
        runtimePort: response.runtimePort,
        runtimeHost: response.runtimeHost,
        lanUrls: response.lanUrls,
      })
      writeSpoilerProtection(normalized.spoilerProtection)
      toast.success(normalized.spoilerProtection ? '已开启防剧透' : '已关闭防剧透')
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, '更新防剧透设置失败'))
    },
  })

  return {
    enabled,
    isPending: mutation.isPending,
    handleToggle: (checked: boolean) => {
      if (!mutation.isPending) mutation.mutate(checked)
    },
  }
}
