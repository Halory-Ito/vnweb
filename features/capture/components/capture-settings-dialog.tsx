import { SlidersHorizontal, RotateCcw } from 'lucide-react'

import { choices, type CaptureSettings } from '../lib/capture-settings'
import { CaptureHotkeyFields } from './capture-hotkey-fields'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
  DialogHeader,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Field, FieldGroup, FieldLabel, FieldSet, FieldLegend } from '@/components/ui/field'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectValue,
} from '@/components/ui/select'

import type { useCaptureSettings } from '../hooks/use-capture-settings'

const groups = [
  [
    '画面',
    [
      ['mode', '捕获方式'],
      ['resolution', '捕获分辨率'],
      ['fps', '目标帧率'],
      ['quality', '画面质量'],
    ],
  ],
  [
    '鼠标与窗口',
    [
      ['cursor', '系统鼠标指针'],
      ['title', '原生标题栏'],
      ['alignment', '鼠标定位'],
    ],
  ],
  [
    '局域网',
    [
      ['share', '局域网共享'],
      ['audio', '音频共享'],
      ['mouse', '鼠标控制'],
    ],
  ],
] as const satisfies readonly (readonly [
  string,
  readonly (readonly [keyof CaptureSettings, string])[],
])[]

export function CaptureSettingsDialog({
  preferences,
  disabled,
}: {
  preferences: ReturnType<typeof useCaptureSettings>
  disabled: boolean
}) {
  const { settings, reset, change } = preferences
  const screen = settings.mode === 'screen'
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          disabled={disabled}
          variant="outline"
          size="icon"
          aria-label="捕获设置"
          title="捕获设置"
        >
          <SlidersHorizontal />
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="flex max-h-[90dvh] flex-col sm:max-w-xl"
      >
        <DialogHeader>
          <DialogTitle>捕获设置</DialogTitle>
        </DialogHeader>
        <div className="flex min-h-0 flex-col gap-5 overflow-y-auto p-1">
          {groups.map(([title, fields]) => (
            <FieldSet key={title} className="gap-2">
              <FieldLegend variant="label">{title}</FieldLegend>
              <FieldGroup className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {fields.map(([key, label]) => {
                  const locked =
                    (screen && (key === 'title' || key === 'alignment')) ||
                    (key === 'alignment' && settings.mouse === 'off')
                  return (
                    <Field key={key} className="min-w-0 gap-1.5" data-disabled={locked}>
                      <FieldLabel htmlFor={'capture-' + key} className="text-muted-foreground">
                        {label}
                      </FieldLabel>
                      <Select
                        disabled={locked}
                        value={settings[key]}
                        onValueChange={(item) => change(key, item)}
                      >
                        <SelectTrigger id={'capture-' + key} className="h-9 w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {Object.entries(choices[key]).map(([item, text]) => (
                              <SelectItem key={item} value={item}>
                                {text}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                  )
                })}
              </FieldGroup>
            </FieldSet>
          ))}
          <CaptureHotkeyFields
            key={JSON.stringify(preferences.bindings)}
            preferences={preferences}
          />
        </div>
        <DialogFooter className="sm:justify-between">
          <Button type="button" variant="outline" onClick={reset}>
            <RotateCcw />
            恢复默认值
          </Button>
          <DialogClose asChild>
            <Button type="button">完成</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
