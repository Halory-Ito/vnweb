'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'

import { Slider } from '@/components/ui/slider'
import {
  DEFAULT_GLASS_SETTINGS,
  getGlassConfigApi,
  normalizeGlassSettings,
  notifyGlassSettingsChanged,
  readGlassSettings,
  updateGlassConfigApi,
  writeGlassSettings,
  type GlassSettings,
} from '@/lib/settings/glass-settings'

export function GlassSection() {
  const queryClient = useQueryClient()
  const [settings, setSettings] = useState(DEFAULT_GLASS_SETTINGS)
  const settingsRef = useRef<GlassSettings>(DEFAULT_GLASS_SETTINGS)
  const pendingSaveRef = useRef<GlassSettings | null>(null)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // 从 config.json 读取配置
  const { data: configData } = useQuery({
    queryKey: ['glass-config'],
    queryFn: getGlassConfigApi,
  })

  // 更新 config.json 的 mutation
  const updateConfigMutation = useMutation({
    mutationFn: updateGlassConfigApi,
    scope: { id: 'glass-config' },
    onSuccess: (response) => {
      if (response?.data) {
        queryClient.setQueryData(['glass-config'], response)
      }
    },
  })
  const mutateRef = useRef(updateConfigMutation.mutate)
  mutateRef.current = updateConfigMutation.mutate

  useEffect(() => {
    const saved = readGlassSettings()
    settingsRef.current = saved
    setSettings(saved)
  }, [])

  // 当 config 数据加载时，同步到本地存储
  useEffect(() => {
    if (!configData?.data) return
    const updatedSettings = normalizeGlassSettings(configData.data)
    const current = settingsRef.current

    if (updatedSettings.blur !== current.blur || updatedSettings.opacity !== current.opacity) {
      settingsRef.current = updatedSettings
      setSettings(updatedSettings)
      writeGlassSettings(updatedSettings)
      notifyGlassSettingsChanged()
    }
  }, [configData])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }
      const pending = pendingSaveRef.current
      if (pending) {
        pendingSaveRef.current = null
        mutateRef.current(pending)
      }
    }
  }, [])

  const update = (next: Partial<GlassSettings>) => {
    const normalized = normalizeGlassSettings({ ...settingsRef.current, ...next })
    settingsRef.current = normalized
    setSettings(normalized)

    // 本地存储、Query 缓存和 CSS 变量立即生效
    writeGlassSettings(normalized)
    notifyGlassSettingsChanged()
    queryClient.setQueryData(['glass-config'], { data: normalized })

    // API 同步到 config.json 使用防抖
    pendingSaveRef.current = normalized
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null
      const pending = pendingSaveRef.current
      pendingSaveRef.current = null
      if (pending) {
        mutateRef.current(pending)
      }
    }, 500)
  }

  return (
    <div className="dark:border-input dark:bg-input/20 space-y-6 rounded-xl border p-6">
      <p className="text-base font-semibold">毛玻璃</p>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">模糊度</span>
          <span className="text-muted-foreground text-sm">{settings.blur}px</span>
        </div>
        <Slider
          min={0}
          max={150}
          step={1}
          value={[settings.blur]}
          onValueChange={(value) => update({ blur: value[0] ?? 0 })}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">透明度</span>
          <span className="text-muted-foreground text-sm">{settings.opacity}%</span>
        </div>
        <Slider
          min={0}
          max={100}
          step={1}
          value={[settings.opacity]}
          onValueChange={(value) => update({ opacity: value[0] ?? 0 })}
        />
      </div>
    </div>
  )
}
