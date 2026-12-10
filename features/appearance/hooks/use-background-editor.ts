'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import {
  DEFAULT_BACKGROUND_SETTINGS,
  getBackgroundConfigApi,
  mergeBackgroundConfigData,
  normalizeBackgroundSettings,
  notifyBackgroundSettingsChanged,
  readBackgroundSettings,
  updateBackgroundConfigApi,
  writeBackgroundSettings,
  type BackgroundConfigApiData,
  type BackgroundSettings,
  type DeviceType,
  type TimelineSeason,
} from '@/lib/settings/background-settings'

function toBackgroundConfigPayload(settings: BackgroundSettings): BackgroundConfigApiData {
  return {
    custom: {
      active: settings.customBackgroundEnabled,
      path: {
        pc: settings.customBackgroundImagePc,
        mobile: settings.customBackgroundImageMobile,
      },
    },
    timeline: {
      mode: settings.timelineBackgroundMode,
      seasons: { ...settings.timelineSeasonBackgrounds },
    },
    transitionStyle: settings.transitionStyle,
    transitionDurationMs: settings.transitionDurationMs,
  }
}

export function useBackgroundEditor() {
  const queryClient = useQueryClient()
  const [settings, setSettings] = useState(DEFAULT_BACKGROUND_SETTINGS)
  const [clearingSeason, setClearingSeason] = useState<TimelineSeason | null>(null)
  const settingsRef = useRef<BackgroundSettings>(DEFAULT_BACKGROUND_SETTINGS)
  const pendingPayloadRef = useRef<BackgroundConfigApiData | null>(null)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // 从 config.json 读取配置
  const { data: configData } = useQuery({
    queryKey: ['background-config'],
    queryFn: getBackgroundConfigApi,
  })

  // 更新 config.json 的 mutation
  const updateConfigMutation = useMutation({
    mutationFn: updateBackgroundConfigApi,
    scope: { id: 'background-config' },
    onSuccess: (response) => {
      if (response?.data) {
        queryClient.setQueryData(['background-config'], response)
      }
    },
  })
  const mutateRef = useRef(updateConfigMutation.mutate)
  mutateRef.current = updateConfigMutation.mutate

  useEffect(() => {
    const saved = readBackgroundSettings()
    settingsRef.current = saved
    setSettings(saved)
  }, [])

  // 当 config 数据加载时，同步到本地存储
  useEffect(() => {
    if (!configData?.data) return
    const config = configData.data
    const current = settingsRef.current

    const needsSync =
      config.custom.active !== current.customBackgroundEnabled ||
      config.custom.path.pc !== current.customBackgroundImagePc ||
      config.custom.path.mobile !== current.customBackgroundImageMobile ||
      config.timeline.mode !== current.timelineBackgroundMode ||
      config.timeline.seasons.spring !== current.timelineSeasonBackgrounds.spring ||
      config.timeline.seasons.summer !== current.timelineSeasonBackgrounds.summer ||
      config.timeline.seasons.autumn !== current.timelineSeasonBackgrounds.autumn ||
      config.timeline.seasons.winter !== current.timelineSeasonBackgrounds.winter ||
      config.transitionStyle !== current.transitionStyle ||
      config.transitionDurationMs !== current.transitionDurationMs

    if (needsSync) {
      const updatedSettings = mergeBackgroundConfigData(readBackgroundSettings(), config)
      settingsRef.current = updatedSettings
      setSettings(updatedSettings)
      writeBackgroundSettings(updatedSettings)
      notifyBackgroundSettingsChanged()
    }
  }, [configData])

  const flushPendingUpdate = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    const pending = pendingPayloadRef.current
    if (pending) {
      pendingPayloadRef.current = null
      mutateRef.current(pending)
    }
  }, [])

  useEffect(() => flushPendingUpdate, [flushPendingUpdate])

  // 立即更新并同步到 config.json（用于非滑块类设置）
  const update = (next: Partial<BackgroundSettings>) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    pendingPayloadRef.current = null
    const normalized = normalizeBackgroundSettings({ ...readBackgroundSettings(), ...next })
    const payload = toBackgroundConfigPayload(normalized)
    settingsRef.current = normalized
    setSettings(normalized)
    writeBackgroundSettings(normalized)
    notifyBackgroundSettingsChanged()
    queryClient.setQueryData(['background-config'], { data: payload })
    mutateRef.current(payload)
  }

  // 带防抖的更新（用于滑块类设置，本地立即生效，API 防抖）
  const updateWithDebounce = (next: Partial<BackgroundSettings>) => {
    const normalized = normalizeBackgroundSettings({ ...settingsRef.current, ...next })
    const payload = toBackgroundConfigPayload(normalized)
    settingsRef.current = normalized
    setSettings(normalized)
    writeBackgroundSettings(normalized)
    notifyBackgroundSettingsChanged()
    queryClient.setQueryData(['background-config'], { data: payload })

    pendingPayloadRef.current = payload
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = setTimeout(flushPendingUpdate, 500)
  }

  const saveBackgroundImage = async (device: DeviceType, url: string) => {
    flushPendingUpdate()
    await updateConfigMutation.mutateAsync({ custom: { path: { [device]: url } } })
  }

  const saveTimelineSeasonImage = async (season: TimelineSeason, url: string) => {
    flushPendingUpdate()
    await updateConfigMutation.mutateAsync({ timeline: { seasons: { [season]: url } } })
  }

  const clearTimelineSeasonImage = async (season: TimelineSeason) => {
    flushPendingUpdate()
    setClearingSeason(season)
    try {
      await updateConfigMutation.mutateAsync({ timeline: { seasons: { [season]: '' } } })
      toast.success('背景图片已清除')
    } catch (error) {
      const message = isAxiosError<{ error?: string }>(error)
        ? error.response?.data?.error
        : error instanceof Error
          ? error.message
          : undefined
      toast.error(message || '清除背景图片失败')
    } finally {
      setClearingSeason(null)
    }
  }

  return {
    settings,
    clearingSeason,
    saveBackgroundImage,
    saveTimelineSeasonImage,
    clearTimelineSeasonImage,
    update,
    updateWithDebounce,
  }
}
