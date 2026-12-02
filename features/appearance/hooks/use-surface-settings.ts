'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTheme } from 'next-themes'
import { useEffect, useRef, useState } from 'react'

import {
  areSurfaceSettingsEqual,
  DEFAULT_CUSTOM_SURFACE_OPACITY,
  DEFAULT_SURFACE_ITEM_SETTINGS,
  DEFAULT_SURFACE_SETTINGS,
  getSurfaceConfigApi,
  isSurfaceItemCustomized,
  normalizeSurfaceColor,
  normalizeSurfaceItem,
  normalizeSurfaceSettings,
  notifySurfaceSettingsChanged,
  readSurfaceSettings,
  updateSurfaceConfigApi,
  writeSurfaceSettings,
  type SurfaceItemSettings,
  type SurfaceSettings,
  type SurfaceTarget,
} from '@/lib/settings/surface-settings'

const SAVE_DEBOUNCE_MS = 400

export function useSurfaceSettings() {
  const queryClient = useQueryClient()
  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [activeTarget, setActiveTarget] = useState<SurfaceTarget>('card')
  const [settings, setSettings] = useState<SurfaceSettings>(DEFAULT_SURFACE_SETTINGS)
  const settingsRef = useRef<SurfaceSettings>(DEFAULT_SURFACE_SETTINGS)
  const pendingSaveRef = useRef<SurfaceSettings | null>(null)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { data: configData } = useQuery({
    queryKey: ['surface-config'],
    queryFn: getSurfaceConfigApi,
  })

  const updateConfigMutation = useMutation({
    mutationFn: updateSurfaceConfigApi,
    scope: { id: 'surface-config' },
    onSuccess: (response) => {
      queryClient.setQueryData(['surface-config'], response)
    },
  })
  const mutateRef = useRef(updateConfigMutation.mutate)
  mutateRef.current = updateConfigMutation.mutate

  useEffect(() => {
    const saved = readSurfaceSettings()
    settingsRef.current = saved
    setMounted(true)
    setSettings(saved)
  }, [])

  useEffect(() => {
    if (!configData?.data) return
    const normalized = normalizeSurfaceSettings(configData.data)
    if (!areSurfaceSettingsEqual(normalized, settingsRef.current)) {
      settingsRef.current = normalized
      setSettings(normalized)
      writeSurfaceSettings(normalized)
      notifySurfaceSettingsChanged()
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

  const applyAndPersist = (
    target: SurfaceTarget,
    nextItem: SurfaceItemSettings,
    immediate = false,
  ) => {
    const nextSettings: SurfaceSettings = {
      ...settingsRef.current,
      [target]: nextItem,
    }
    settingsRef.current = nextSettings
    setSettings(nextSettings)
    writeSurfaceSettings(nextSettings)
    notifySurfaceSettingsChanged()
    queryClient.setQueryData(['surface-config'], { data: nextSettings })

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }

    if (immediate) {
      pendingSaveRef.current = null
      mutateRef.current(nextSettings)
      return
    }

    pendingSaveRef.current = nextSettings
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null
      const pending = pendingSaveRef.current
      pendingSaveRef.current = null
      if (pending) {
        mutateRef.current(pending)
      }
    }, SAVE_DEBOUNCE_MS)
  }

  const updateActiveColor = (color: string) => {
    const current = settingsRef.current[activeTarget]
    const normalizedColor = normalizeSurfaceColor(color)
    const nextOpacity = current.opacity === null ? DEFAULT_CUSTOM_SURFACE_OPACITY : current.opacity
    applyAndPersist(activeTarget, {
      ...current,
      color: normalizedColor,
      opacity: nextOpacity,
    })
  }

  const updateActive = (patch: Partial<SurfaceItemSettings>) => {
    const current = settingsRef.current[activeTarget]
    const nextItem = normalizeSurfaceItem({ ...current, ...patch })
    applyAndPersist(activeTarget, nextItem)
  }

  const resetActiveTarget = () => {
    applyAndPersist(activeTarget, { ...DEFAULT_SURFACE_ITEM_SETTINGS }, true)
  }

  const activeItem = settings[activeTarget]
  const hasActiveCustom = isSurfaceItemCustomized(activeItem)
  const isDarkTheme = mounted && resolvedTheme === 'dark'
  const defaultSwatchColor = isDarkTheme ? '#171717' : '#ffffff'
  const defaultOpacityValue = isDarkTheme ? 20 : 100

  return {
    activeTarget,
    setActiveTarget,
    activeItem,
    hasActiveCustom,
    colorPickerValue: activeItem.color || defaultSwatchColor,
    opacitySliderValue: activeItem.opacity ?? defaultOpacityValue,
    updateActiveColor,
    updateActive,
    resetActiveTarget,
  }
}
