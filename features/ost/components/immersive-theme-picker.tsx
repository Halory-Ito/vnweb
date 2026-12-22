'use client'

import { Check, ImageIcon, Layers, Palette, Shuffle } from 'lucide-react'
import { useRef, useState } from 'react'

import {
  getImmersiveTheme,
  IMMERSIVE_THEMES,
  resolveImmersiveBackgroundId,
  resolveImmersiveThemeId,
  type ImmersiveBackgroundId,
  type ImmersiveThemeId,
} from '../lib/immersive-themes'
import { ImmersiveBackdropPanel } from './immersive-backdrop-panel'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

type PickerTab = 'effects' | 'backdrop'

type ImmersiveThemePickerProps = {
  theme: ImmersiveThemeId
  background: ImmersiveBackgroundId
  cinema: boolean
  randomPerSong: boolean
  onChange: (id: ImmersiveThemeId) => void
  onBackgroundChange: (id: ImmersiveBackgroundId) => void
  onCinemaChange: (value: boolean) => void
  onRandomPerSongChange: (value: boolean) => void
  onOpenChange?: (open: boolean) => void
}

export function ImmersiveThemePicker({
  theme,
  background,
  cinema,
  randomPerSong,
  onChange,
  onBackgroundChange,
  onCinemaChange,
  onRandomPerSongChange,
  onOpenChange,
}: ImmersiveThemePickerProps) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null)
  const [tab, setTab] = useState<PickerTab>('effects')
  const resolvedTheme = resolveImmersiveThemeId(theme)
  const resolvedBg = resolveImmersiveBackgroundId(background)
  const current = getImmersiveTheme(resolvedTheme)

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setPortalContainer(
        triggerRef.current?.closest<HTMLElement>('[data-slot="dialog-content"]') ?? null,
      )
    }
    setOpen(nextOpen)
    onOpenChange?.(nextOpen)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          ref={triggerRef}
          type="button"
          variant="outline"
          size="sm"
          aria-label="切换视觉效果"
          className="h-8 gap-1.5 rounded-full px-2.5 text-xs"
        >
          <Palette className="size-3.5" />
          <span>{cinema ? `影厅 · ${current.label}` : current.label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        container={portalContainer ?? undefined}
        side="top"
        align="start"
        sideOffset={10}
        className="bg-popover/92 z-[60] w-[min(92vw,30rem)] rounded-2xl p-2 shadow-xl backdrop-blur-2xl"
      >
        <div className="mb-2 flex items-center justify-between gap-2 px-1">
          <div className="bg-muted/60 inline-flex rounded-full border p-0.5">
            <button
              type="button"
              onClick={() => setTab('effects')}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
                tab === 'effects'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Palette className="size-3" />
              歌词效果 ({IMMERSIVE_THEMES.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('backdrop')}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
                tab === 'backdrop'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Layers className="size-3" />
              背景与场景
            </button>
          </div>

          <label className="flex cursor-pointer items-center gap-1.5 text-xs select-none">
            <Shuffle className={cn('size-3', randomPerSong && 'text-primary')} />
            <span>切歌随机</span>
            <Switch
              aria-label="每首歌随机切换歌词效果"
              checked={randomPerSong}
              onCheckedChange={onRandomPerSongChange}
              className="scale-75"
            />
          </label>
        </div>

        {tab === 'effects' ? (
          <div
            role="radiogroup"
            aria-label="沉浸式视觉效果"
            className="grid max-h-72 grid-cols-1 gap-1 overflow-y-auto overscroll-contain pr-0.5 sm:grid-cols-2"
          >
            {IMMERSIVE_THEMES.map((item) => {
              const selected = item.id === resolvedTheme
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    onChange(item.id)
                    handleOpenChange(false)
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left transition-colors',
                    selected ? 'bg-primary/10 text-primary' : 'text-foreground hover:bg-accent/60',
                  )}
                >
                  {item.id === 'backdrop' ? (
                    <span className="bg-muted/80 border-border/60 flex size-6 shrink-0 items-center justify-center rounded-full border">
                      <ImageIcon className="size-3.5" />
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="border-foreground/15 size-6 shrink-0 rounded-full border shadow-xs"
                      style={{
                        background: `linear-gradient(135deg, ${item.palette[0]}, ${item.palette[1]}, ${item.palette[2]})`,
                      }}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{item.label}</p>
                    <p className="text-muted-foreground truncate text-[11px]">{item.subtitle}</p>
                  </div>
                  {selected ? <Check className="size-3.5 shrink-0" /> : null}
                </button>
              )
            })}
          </div>
        ) : (
          <ImmersiveBackdropPanel
            background={resolvedBg}
            cinema={cinema}
            disabledBackground={Boolean(current.selfBackground)}
            onBackgroundChange={onBackgroundChange}
            onCinemaChange={onCinemaChange}
          />
        )}
      </PopoverContent>
    </Popover>
  )
}
