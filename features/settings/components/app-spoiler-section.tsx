'use client'

import { useId } from 'react'

import { useSpoilerProtectionEditor } from '../hooks/use-spoiler-protection-editor'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

export function AppSpoilerSection() {
  const id = useId()
  const { enabled, isPending, handleToggle } = useSpoilerProtectionEditor()

  return (
    <section
      aria-labelledby="app-spoiler-settings-title"
      className="dark:border-input dark:bg-input/20 flex flex-col gap-4 rounded-xl border p-6"
    >
      <h2 id="app-spoiler-settings-title" className="text-base font-semibold">
        防剧透
      </h2>

      <div className="flex min-h-8 items-center justify-between gap-3">
        <Label htmlFor={`${id}-spoiler`}>开启防剧透</Label>
        <Switch
          id={`${id}-spoiler`}
          checked={enabled}
          disabled={isPending}
          onCheckedChange={handleToggle}
        />
      </div>
    </section>
  )
}
