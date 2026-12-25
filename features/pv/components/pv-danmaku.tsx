import { useContext, type ReactNode } from 'react'

import { DanmakuContext, useDanmaku } from '../hooks/use-danmaku'
import { useDanmakuCanvas } from '../hooks/use-danmaku-canvas'
import { usePlayerScreen } from '../hooks/use-pv-fullscreen'
import { Button } from '@/components/ui/button'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import { Slider } from '@/components/ui/slider'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'

const controls = [
  ['opacity', '不透明度', 10, 100, 5, '%'],
  ['size', '字号', 14, 42, 2, 'px'],
  ['speed', '滚动速度', 50, 200, 10, '%'],
  ['area', '显示区域', 25, 100, 25, '%'],
] as const

export function DanmakuProvider({ url, children }: { url: string; children: ReactNode }) {
  const state = useDanmaku(url)
  return <DanmakuContext.Provider value={url ? state : null}>{children}</DanmakuContext.Provider>
}

export function DanmakuLayer({ video }: { video: HTMLVideoElement }) {
  const { ref, visible } = useDanmakuCanvas(video)
  return visible ? (
    <canvas aria-hidden ref={ref} className="pointer-events-none absolute inset-0 size-full" />
  ) : null
}

export function DanmakuSettings() {
  const state = useContext(DanmakuContext)
  const screen = usePlayerScreen()
  if (!state) return null
  const { enabled, toggle, options, setOptions, message, retry } = state
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="弹幕设置"
          aria-label="弹幕设置"
          className="text-white hover:bg-white/15 hover:text-white dark:hover:bg-white/15"
        >
          <span className={enabled ? 'rounded-sm bg-white px-1 text-black' : 'opacity-75'}>弹</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        container={screen.container}
        side="top"
        align="center"
        className="flex max-h-(--radix-popover-content-available-height) w-64 max-w-[90vw] flex-col gap-4 overflow-y-auto text-sm"
      >
        <label className="flex items-center justify-between font-medium">
          显示弹幕
          <Switch checked={enabled} onCheckedChange={toggle} />
        </label>
        {state.loading && <Spinner aria-label="正在加载弹幕" />}
        {message && (
          <div role="status" className="text-muted-foreground flex items-center justify-between">
            {message}
            {retry && (
              <Button type="button" variant="outline" size="sm" onClick={retry}>
                重试
              </Button>
            )}
          </div>
        )}
        {controls.map(([key, label, min, max, step, unit]) => (
          <div key={key} className="flex flex-col gap-2">
            <div className="flex justify-between">
              {label}
              <span className="tabular-nums">
                {options[key]}
                {unit}
              </span>
            </div>
            <Slider
              thumbLabel={label}
              min={min}
              max={max}
              step={step}
              value={[options[key]]}
              onValueChange={([value]) => setOptions((prev) => ({ ...prev, [key]: value }))}
            />
          </div>
        ))}
      </PopoverContent>
    </Popover>
  )
}
