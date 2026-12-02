'use client'

import { useSurfaceSettings } from '../hooks/use-surface-settings'
import AppearanceColorInput from './appearance-color-input'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { MAX_SURFACE_BLUR } from '@/lib/settings/surface-settings'

export function SurfaceSection() {
  const {
    activeTarget,
    setActiveTarget,
    activeItem,
    hasActiveCustom,
    colorPickerValue,
    opacitySliderValue,
    updateActiveColor,
    updateActive,
    resetActiveTarget,
  } = useSurfaceSettings()

  return (
    <section
      aria-labelledby="surface-settings-title"
      className="dark:border-input dark:bg-input/20 space-y-6 rounded-xl border p-6"
    >
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-3">
        <h2 id="surface-settings-title" className="text-base font-semibold">
          卡片与按钮
        </h2>
        {hasActiveCustom ? (
          <Button type="button" variant="outline" size="sm" onClick={resetActiveTarget}>
            恢复默认
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-medium">配置对象</span>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          aria-label="卡片与按钮配置对象"
          value={activeTarget}
          onValueChange={(value) => {
            if (value === 'card' || value === 'button') {
              setActiveTarget(value)
            }
          }}
        >
          <ToggleGroupItem value="card">卡片</ToggleGroupItem>
          <ToggleGroupItem value="button">按钮</ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">背景颜色</span>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-sm">{activeItem.color || '默认'}</span>
          <AppearanceColorInput
            aria-label="背景颜色"
            value={colorPickerValue}
            onChange={(event) => updateActiveColor(event.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">透明度</span>
          <span className="text-muted-foreground text-sm">
            {activeItem.opacity === null ? '默认' : `${activeItem.opacity}%`}
          </span>
        </div>
        <Slider
          aria-label="透明度"
          min={0}
          max={100}
          step={1}
          value={[opacitySliderValue]}
          onValueChange={(value) => updateActive({ opacity: value[0] ?? opacitySliderValue })}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">模糊度</span>
          <span className="text-muted-foreground text-sm">{activeItem.blur}px</span>
        </div>
        <Slider
          aria-label="模糊度"
          min={0}
          max={MAX_SURFACE_BLUR}
          step={1}
          value={[activeItem.blur]}
          onValueChange={(value) => updateActive({ blur: value[0] ?? 0 })}
        />
      </div>
    </section>
  )
}
