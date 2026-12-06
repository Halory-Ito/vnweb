'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import {
  normalizeAppSettings,
  updateAppSettingsApi,
  writeAppSettings,
  type AppSettingsResponse,
} from '@/lib/settings/app-settings'

function getErrorMessage(error: unknown, fallback: string): string {
  const err = error as { response?: { data?: { error?: string } }; message?: string }
  return err.response?.data?.error || err.message || fallback
}

export function usePlaytimeTrackingEditor(enabled: boolean) {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (trackActiveWindowOnly: boolean) => updateAppSettingsApi({ trackActiveWindowOnly }),
    onSuccess: (response) => {
      const normalized = normalizeAppSettings(response.data)
      queryClient.setQueryData<AppSettingsResponse>(['app-settings'], {
        data: normalized,
        runtimePort: response.runtimePort,
        runtimeHost: response.runtimeHost,
        lanUrls: response.lanUrls,
      })
      writeAppSettings(normalized)
      toast.success(
        normalized.trackActiveWindowOnly
          ? '已开启仅在游戏窗口激活时计时'
          : '已关闭仅在游戏窗口激活时计时',
      )
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, '更新游玩计时设置失败'))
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
