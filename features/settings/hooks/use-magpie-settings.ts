'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import { getMagpieSettingsApi, selectExeFile, updateMagpieSettingsApi } from '@/api'
import { isDesktopRuntime, pickDesktopGamePath } from '@/lib/desktop-window'
import { hasControlCharacters } from '@/lib/settings/app-settings'
import { DEFAULT_MAGPIE_SETTINGS } from '@/lib/settings/magpie-settings'

import type { MagpieSettings, MagpieSettingsPatch } from '@/types/magpie'

function getErrorMessage(error: unknown, fallback: string): string {
  const err = error as { response?: { data?: { error?: string } }; message?: string }
  return err.response?.data?.error || err.message || fallback
}

export function useMagpieSettings() {
  const queryClient = useQueryClient()
  const [exeDraft, setExeDraft] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['magpie-settings'],
    queryFn: getMagpieSettingsApi,
  })

  const savedSettings = query.data ?? DEFAULT_MAGPIE_SETTINGS
  const pathInput = exeDraft ?? savedSettings.exePath

  const applySavedSettings = (next: MagpieSettings) => {
    queryClient.setQueryData<MagpieSettings>(['magpie-settings'], next)
  }

  const toggleMutation = useMutation({
    mutationFn: (enabled: boolean) => updateMagpieSettingsApi({ enabled }),
    onSuccess: ({ data: next }) => {
      applySavedSettings(next)
      if (next.enabled && !next.exePath) {
        toast.info('已开启，请配置 Magpie 可执行文件路径')
      } else {
        toast.success(
          next.enabled ? '已开启启动游戏时同时启动 Magpie' : '已关闭启动游戏时同时启动 Magpie',
        )
      }
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, '更新 Magpie 开关失败'))
    },
  })

  const saveMutation = useMutation({
    mutationFn: (patch: MagpieSettingsPatch) => updateMagpieSettingsApi(patch),
    onSuccess: ({ data: next }) => {
      applySavedSettings(next)
      setExeDraft(null)
      toast.success(next.exePath ? 'Magpie 路径已保存' : 'Magpie 路径已清空')
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, '保存 Magpie 设置失败'))
    },
  })

  const pickExeMutation = useMutation({
    mutationFn: () =>
      isDesktopRuntime()
        ? pickDesktopGamePath('executable')
        : selectExeFile('选择 Magpie 可执行文件'),
    onSuccess: (pickedPath) => {
      if (pickedPath) {
        setExeDraft(pickedPath)
      }
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, '选择 Magpie 可执行文件失败'))
    },
  })

  const isBusy = toggleMutation.isPending || saveMutation.isPending || pickExeMutation.isPending
  const hasPathChanges = exeDraft !== null && exeDraft.trim() !== savedSettings.exePath
  const hasPathValue = Boolean(savedSettings.exePath) || Boolean(pathInput.trim())

  const handleToggleEnabled = (checked: boolean) => {
    if (!isBusy) toggleMutation.mutate(checked)
  }

  const handleSavePath = () => {
    if (isBusy) return
    if (hasControlCharacters(pathInput)) {
      toast.error('Magpie 路径不能包含控制字符')
      return
    }
    saveMutation.mutate({ exePath: pathInput.trim() })
  }

  const handleClearPath = () => {
    if (isBusy) return
    setExeDraft(null)
    if (savedSettings.exePath) {
      saveMutation.mutate({ exePath: '' })
    }
  }

  const handlePickExe = () => {
    if (!isBusy) pickExeMutation.mutate()
  }

  const handleSubmitPath = (event: React.FormEvent) => {
    event.preventDefault()
    if (hasPathChanges && !isBusy) handleSavePath()
  }

  return {
    query,
    savedSettings,
    pathInput,
    hasPathChanges,
    hasPathValue,
    isBusy,
    isSaving: saveMutation.isPending,
    isPickingExe: pickExeMutation.isPending,
    setPathInput: setExeDraft,
    handleToggleEnabled,
    handlePickExe,
    handleClearPath,
    handleSubmitPath,
  }
}
