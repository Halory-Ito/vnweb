'use client'

import { useEffect, useRef, useState } from 'react'

import { Slider } from '@/components/ui/slider'
import {
  DEFAULT_CHART_SETTINGS,
  notifyChartSettingsChanged,
  readChartSettings,
  writeChartSettings,
  type ChartSettings,
} from '@/lib/settings/chart-settings'

export function ChartSection() {
  const [draftColor, setDraftColor] = useState(DEFAULT_CHART_SETTINGS.color)
  const [draftOpacity, setDraftOpacity] = useState(DEFAULT_CHART_SETTINGS.opacity)
  const settingsRef = useRef<ChartSettings>(DEFAULT_CHART_SETTINGS)
  const pendingSaveRef = useRef<ChartSettings | null>(null)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hasLoadedRef = useRef(false)

  useEffect(() => {
    if (hasLoadedRef.current) {
      return
    }
    hasLoadedRef.current = true

    void readChartSettings().then((saved) => {
      settingsRef.current = saved
      setDraftColor(saved.color)
      setDraftOpacity(saved.opacity)
    })
  }, [])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }
      const pending = pendingSaveRef.current
      if (pending) {
        pendingSaveRef.current = null
        void writeChartSettings(pending).then(notifyChartSettingsChanged)
      }
    }
  }, [])

  const handleColorChange = (color: string) => {
    setDraftColor(color)
  }

  const handleColorConfirm = async () => {
    if (draftColor !== settingsRef.current.color) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }
      pendingSaveRef.current = null
      const merged: ChartSettings = { ...settingsRef.current, color: draftColor }
      settingsRef.current = merged
      await writeChartSettings(merged)
      notifyChartSettingsChanged()
    }
  }

  const handleOpacityChange = (opacity: number) => {
    setDraftOpacity(opacity)
    const merged: ChartSettings = { ...settingsRef.current, opacity }
    settingsRef.current = merged
    pendingSaveRef.current = merged

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    debounceTimerRef.current = setTimeout(async () => {
      debounceTimerRef.current = null
      const pending = pendingSaveRef.current
      pendingSaveRef.current = null
      if (pending) {
        await writeChartSettings(pending)
        notifyChartSettingsChanged()
      }
    }, 500)
  }

  return (
    <div className="dark:border-input dark:bg-input/20 space-y-6 rounded-xl border p-6">
      <p className="text-base font-semibold">图表</p>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">图表颜色</span>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm">{draftColor}</span>
            <input
              type="color"
              value={draftColor}
              onChange={(e) => handleColorChange(e.target.value)}
              onBlur={handleColorConfirm}
              className="border-input h-8 w-8 cursor-pointer rounded border"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">图表透明度</span>
          <span className="text-muted-foreground text-sm">{draftOpacity}%</span>
        </div>
        <Slider
          min={0}
          max={100}
          step={1}
          value={[draftOpacity]}
          onValueChange={(value) => handleOpacityChange(value[0] ?? 100)}
        />
      </div>
    </div>
  )
}
