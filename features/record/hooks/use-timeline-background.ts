'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useSetAtom } from 'jotai'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import {
  observeTimelineDays,
  getSeasonFromDate,
  resolveActiveGameBgFromViewport,
  resolveActiveSeasonFromViewport,
} from '../lib/timeline-background'
import { bgAtom } from '@/atom/global'
import { buildGameImagePreviewUrl } from '@/lib/game-image-preview'
import {
  BACKGROUND_SETTINGS_EVENT,
  BACKGROUND_SETTINGS_STORAGE_KEY,
  DEFAULT_BACKGROUND_SETTINGS,
  getDefaultBackgroundImage,
  normalizeBackgroundSettings,
  notifyBackgroundSettingsChanged,
  readBackgroundSettings,
  updateBackgroundConfigApi,
  writeBackgroundSettings,
  type BackgroundSettings,
  type TimelineBackgroundMode,
} from '@/lib/settings/background-settings'

import type { RecordActivityDay } from '../lib/record-activity'
import type { RecordActivity } from '@/types'
import type { RefObject } from 'react'

const SCROLL_TRAILING_MS = 100
const SCROLL_MAX_WAIT_MS = 220

type UseTimelineBackgroundParams = {
  viewportRef: RefObject<HTMLDivElement | null>
  horizontal: boolean
  days: RecordActivityDay[]
  games: RecordActivity['games'] | undefined
  filterKey: string
}

export function useTimelineBackground({
  viewportRef,
  horizontal,
  days,
  games,
  filterKey,
}: UseTimelineBackgroundParams) {
  const setBg = useSetAtom(bgAtom)
  const queryClient = useQueryClient()
  const [settings, setSettings] = useState<BackgroundSettings>(DEFAULT_BACKGROUND_SETTINGS)
  const settingsRef = useRef<BackgroundSettings>(DEFAULT_BACKGROUND_SETTINGS)
  const lastAppliedBgRef = useRef<string | null>(null)
  const rafRef = useRef<number | null>(null)
  const trailingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastRunAtRef = useRef(0)

  const updateModeMutation = useMutation({
    mutationFn: (mode: TimelineBackgroundMode) => updateBackgroundConfigApi({ timeline: { mode } }),
    scope: { id: 'background-config' },
    onSuccess: (response) => {
      if (response?.data) {
        queryClient.setQueryData(['background-config'], response)
      }
    },
    onError: (error) => {
      const message = isAxiosError<{ error?: string }>(error)
        ? error.response?.data?.error
        : error instanceof Error
          ? error.message
          : undefined
      toast.error(message || '保存时间线背景模式失败')
    },
  })

  useEffect(() => {
    const syncSettings = () => {
      const next = readBackgroundSettings()
      settingsRef.current = next
      setSettings(next)
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === BACKGROUND_SETTINGS_STORAGE_KEY) {
        syncSettings()
      }
    }

    syncSettings()
    window.addEventListener(BACKGROUND_SETTINGS_EVENT, syncSettings)
    window.addEventListener('storage', handleStorage)

    return () => {
      window.removeEventListener(BACKGROUND_SETTINGS_EVENT, syncSettings)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  // Preload configured season images in season mode for smoother cross-fades.
  useEffect(() => {
    if (settings.timelineBackgroundMode !== 'season') return
    const urls = Object.values(settings.timelineSeasonBackgrounds).filter(Boolean)
    for (const url of urls) {
      const image = new Image()
      image.src = buildGameImagePreviewUrl(url)
    }
  }, [settings.timelineBackgroundMode, settings.timelineSeasonBackgrounds])

  const applyCurrentBackground = useCallback(() => {
    const currentSettings = settingsRef.current
    const fallbackBg = getDefaultBackgroundImage(currentSettings)
    const mode = currentSettings.timelineBackgroundMode
    const viewport = viewportRef.current

    let nextBg = fallbackBg

    if (mode === 'season' && days.length > 0) {
      const season = viewport
        ? resolveActiveSeasonFromViewport(viewport, horizontal, days[0]?.date)
        : days[0]?.date
          ? getSeasonFromDate(days[0].date)
          : null
      const seasonBg = season ? currentSettings.timelineSeasonBackgrounds[season] : ''
      nextBg = seasonBg || fallbackBg
    } else if (mode === 'game' && days.length > 0 && games) {
      const fallbackGameId = days[0]?.events[0]?.gameId
      const gameBg = viewport
        ? resolveActiveGameBgFromViewport(viewport, horizontal, games, fallbackGameId)
        : fallbackGameId !== undefined
          ? (games[fallbackGameId]?.bg?.trim() ?? '')
          : ''
      nextBg = gameBg || fallbackBg
    }

    if (nextBg !== lastAppliedBgRef.current) {
      lastAppliedBgRef.current = nextBg
      setBg(nextBg)
    }
  }, [days, games, horizontal, setBg, viewportRef])

  // Apply immediately when data, orientation, filter, or background settings change.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      lastRunAtRef.current = performance.now()
      applyCurrentBackground()
    })
    return () => window.cancelAnimationFrame(frame)
  }, [applyCurrentBackground, filterKey, settings])

  // Track timeline scroll (including horizontal inner column vertical scroll) without causing page re-renders.
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport || days.length === 0 || settings.timelineBackgroundMode === 'default') return

    const flush = () => {
      if (trailingTimerRef.current) {
        clearTimeout(trailingTimerRef.current)
        trailingTimerRef.current = null
      }
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
      }
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null
        lastRunAtRef.current = performance.now()
        applyCurrentBackground()
      })
    }

    const scheduleUpdate = () => {
      const elapsed = performance.now() - lastRunAtRef.current
      if (elapsed >= SCROLL_MAX_WAIT_MS) {
        flush()
        return
      }
      if (trailingTimerRef.current) {
        clearTimeout(trailingTimerRef.current)
      }
      trailingTimerRef.current = setTimeout(flush, SCROLL_TRAILING_MS)
    }

    const stopObserving = observeTimelineDays(viewport, scheduleUpdate)
    const resizeObserver = new ResizeObserver(scheduleUpdate)
    resizeObserver.observe(viewport)
    viewport.addEventListener('scroll', scheduleUpdate, { passive: true, capture: true })

    return () => {
      stopObserving()
      resizeObserver.disconnect()
      viewport.removeEventListener('scroll', scheduleUpdate, { capture: true })
      if (trailingTimerRef.current) {
        clearTimeout(trailingTimerRef.current)
        trailingTimerRef.current = null
      }
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [
    applyCurrentBackground,
    days.length,
    horizontal,
    settings.timelineBackgroundMode,
    viewportRef,
  ])

  // Restore default background when leaving the timeline page.
  useEffect(() => {
    return () => {
      lastAppliedBgRef.current = null
      setBg(getDefaultBackgroundImage(readBackgroundSettings()))
    }
  }, [setBg])

  const { mutate: persistMode } = updateModeMutation

  const changeBackgroundMode = useCallback(
    (mode: TimelineBackgroundMode) => {
      if (mode === settingsRef.current.timelineBackgroundMode) return
      const nextSettings = normalizeBackgroundSettings({
        ...readBackgroundSettings(),
        timelineBackgroundMode: mode,
      })
      settingsRef.current = nextSettings
      setSettings(nextSettings)
      writeBackgroundSettings(nextSettings)
      notifyBackgroundSettingsChanged()
      persistMode(mode)
    },
    [persistMode],
  )

  return {
    backgroundMode: settings.timelineBackgroundMode,
    changeBackgroundMode,
  }
}
