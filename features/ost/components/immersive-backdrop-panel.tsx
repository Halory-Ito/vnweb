'use client'

import { Check, Clapperboard } from 'lucide-react'

import { IMMERSIVE_BACKGROUNDS, type ImmersiveBackgroundId } from '../lib/immersive-themes'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

type ImmersiveBackdropPanelProps = {
  background: ImmersiveBackgroundId
  cinema: boolean
  disabledBackground: boolean
  onBackgroundChange: (id: ImmersiveBackgroundId) => void
  onCinemaChange: (value: boolean) => void
}

export function ImmersiveBackdropPanel({
  background,
  cinema,
  disabledBackground,
  onBackgroundChange,
  onCinemaChange,
}: ImmersiveBackdropPanelProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between rounded-xl border px-3 py-2">
        <div className="flex items-center gap-2">
          <Clapperboard className={cn('size-4', cinema && 'text-primary')} />
          <div>
            <p className="text-xs font-semibold">影厅场景</p>
            <p className="text-muted-foreground text-[11px]">将歌词效果投映到影院银幕中</p>
          </div>
        </div>
        <Switch
          aria-label="开启影厅场景"
          checked={cinema}
          onCheckedChange={onCinemaChange}
          className="scale-90"
        />
      </div>

      <div
        role="radiogroup"
        aria-label="沉浸式背景氛围"
        className="grid grid-cols-1 gap-1 sm:grid-cols-2"
      >
        {IMMERSIVE_BACKGROUNDS.map((item) => {
          const selected = item.id === background
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabledBackground}
              onClick={() => onBackgroundChange(item.id)}
              className={cn(
                'flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45',
                selected ? 'bg-primary/10 text-primary' : 'text-foreground hover:bg-accent/60',
              )}
            >
              <span
                aria-hidden="true"
                className="border-foreground/15 size-5 shrink-0 rounded-full border"
                style={{
                  background: `linear-gradient(135deg, ${item.palette[0]}, ${item.palette[1]}, ${item.palette[2]})`,
                }}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold">{item.label}</p>
                <p className="text-muted-foreground truncate text-[11px]">{item.subtitle}</p>
              </div>
              {selected ? <Check className="size-3.5 shrink-0" /> : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}
