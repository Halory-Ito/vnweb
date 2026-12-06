'use client'

import { useId } from 'react'

import { usePlaytimeTrackingEditor } from '../hooks/use-playtime-tracking-editor'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

type AppPlaytimeSectionProps = {
  trackActiveWindowOnly: boolean
}

export function AppPlaytimeSection({ trackActiveWindowOnly }: AppPlaytimeSectionProps) {
  const id = useId()
  const { enabled, isPending, handleToggle } = usePlaytimeTrackingEditor(trackActiveWindowOnly)

  return (
    <section
      aria-labelledby="app-playtime-settings-title"
      className="dark:border-input dark:bg-input/20 flex flex-col gap-4 rounded-xl border p-6"
    >
      <h2 id="app-playtime-settings-title" className="text-base font-semibold">
        游玩计时
      </h2>

      <div className="flex min-h-8 items-center justify-between gap-3">
        <Label htmlFor={`${id}-active-window-only`}>仅在游戏窗口激活时计时</Label>
        <Switch
          id={`${id}-active-window-only`}
          checked={enabled}
          disabled={isPending}
          onCheckedChange={handleToggle}
        />
      </div>
    </section>
  )
}
