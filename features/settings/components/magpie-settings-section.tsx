'use client'

import { FolderOpenIcon, Loader2 } from 'lucide-react'
import { useId } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

import type { useMagpieSettings } from '../hooks/use-magpie-settings'

type MagpieSettingsSectionProps = {
  magpie: ReturnType<typeof useMagpieSettings>
}

export function MagpieSettingsSection({ magpie }: MagpieSettingsSectionProps) {
  const id = useId()
  const { savedSettings, isBusy } = magpie

  return (
    <section
      aria-labelledby="magpie-settings-title"
      className="dark:border-input dark:bg-input/20 flex flex-col gap-4 rounded-xl border p-6"
    >
      <h2 id="magpie-settings-title" className="text-base font-semibold">
        Magpie
      </h2>

      <div className="flex min-h-8 items-center justify-between gap-3">
        <Label htmlFor={`${id}-enabled`}>启动游戏时同时启动 Magpie</Label>
        <Switch
          id={`${id}-enabled`}
          checked={savedSettings.enabled}
          disabled={isBusy}
          onCheckedChange={magpie.handleToggleEnabled}
        />
      </div>

      <form className="flex flex-col gap-3" onSubmit={magpie.handleSubmitPath}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <Label htmlFor={`${id}-exe`}>Magpie 路径</Label>
          <div className="flex w-full gap-2 sm:max-w-md">
            <Input
              id={`${id}-exe`}
              value={magpie.pathInput}
              disabled={isBusy}
              placeholder="例如：D:\Tools\Magpie\Magpie.exe"
              onChange={(e) => magpie.setPathInput(e.target.value)}
              className="min-w-0 flex-1"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={isBusy}
              aria-label="选择 Magpie 可执行文件"
              onClick={magpie.handlePickExe}
            >
              {magpie.isPickingExe ? (
                <Loader2 className="animate-spin" />
              ) : (
                <FolderOpenIcon className="size-4" />
              )}
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {magpie.hasPathValue ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={magpie.handleClearPath}
            >
              清空
            </Button>
          ) : null}
          <Button
            type="submit"
            variant="outline"
            size="sm"
            disabled={isBusy || !magpie.hasPathChanges}
          >
            {magpie.isSaving ? <Loader2 className="animate-spin" /> : '保存'}
          </Button>
        </div>
      </form>
    </section>
  )
}
