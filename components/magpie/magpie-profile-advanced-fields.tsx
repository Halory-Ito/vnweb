'use client'

import { useId } from 'react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  clampMagpieNumber,
  MAGPIE_ADVANCED_SELECTS,
  MAGPIE_CROP_SIDES,
  MAGPIE_FLAG_SWITCHES,
  MAGPIE_THRESHOLD_FIELDS,
} from '@/lib/settings/magpie-settings'

import type { MagpieProfileConfig } from '@/types/magpie'

type MagpieProfileAdvancedFieldsProps = {
  value: MagpieProfileConfig
  onChange: (next: MagpieProfileConfig) => void
  disabled?: boolean
  showLaunchParameters?: boolean
}

export function MagpieProfileAdvancedFields({
  value,
  onChange,
  disabled = false,
  showLaunchParameters = false,
}: MagpieProfileAdvancedFieldsProps) {
  const id = useId()
  const patch = (next: Partial<MagpieProfileConfig>) => onChange({ ...value, ...next })

  return (
    <div className="space-y-4 border-t pt-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {MAGPIE_ADVANCED_SELECTS.map((f) => (
          <div key={f.key} className="flex flex-col gap-2">
            <Label htmlFor={`${id}-${f.key}`}>{f.label}</Label>
            <Select
              value={String(value[f.key])}
              disabled={disabled}
              onValueChange={(v) => patch({ [f.key]: Number(v) })}
            >
              <SelectTrigger id={`${id}-${f.key}`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {f.options.map((o) => (
                  <SelectItem key={o.value} value={String(o.value)}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {'customKey' in f && value[f.key] === f.customAt ? (
              <Input
                type="number"
                step="0.05"
                min={f.min}
                max={100}
                className="tabular-nums"
                aria-label={`自定义${f.label}`}
                disabled={disabled}
                value={value[f.customKey]}
                onChange={(e) =>
                  patch({
                    [f.customKey]: clampMagpieNumber(e.target.value, f.fb, f.min, 100),
                  })
                }
              />
            ) : null}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {MAGPIE_FLAG_SWITCHES.map(([key, label]) => (
          <div key={key} className="flex min-h-8 items-center justify-between gap-3">
            <Label htmlFor={`${id}-${key}`}>{label}</Label>
            <Switch
              id={`${id}-${key}`}
              checked={value[key]}
              disabled={disabled}
              onCheckedChange={(checked) => patch({ [key]: checked })}
            />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {MAGPIE_THRESHOLD_FIELDS.map(([tKey, vKey, label, inputLabel, step, min, max]) => (
          <div key={tKey} className="space-y-2">
            <div className="flex min-h-8 items-center justify-between gap-3">
              <Label htmlFor={`${id}-${tKey}`}>{label}</Label>
              <Switch
                id={`${id}-${tKey}`}
                checked={value[tKey]}
                disabled={disabled}
                onCheckedChange={(checked) => patch({ [tKey]: checked })}
              />
            </div>
            {value[tKey] ? (
              <Input
                type="number"
                step={step}
                min={min}
                max={max}
                className="tabular-nums"
                aria-label={inputLabel}
                disabled={disabled}
                value={value[vKey]}
                onChange={(e) =>
                  patch({ [vKey]: clampMagpieNumber(e.target.value, value[vKey], min, max) })
                }
              />
            ) : null}
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex min-h-8 items-center justify-between gap-3">
          <Label htmlFor={`${id}-cropping`}>自定义裁剪</Label>
          <Switch
            id={`${id}-cropping`}
            checked={value.croppingEnabled}
            disabled={disabled}
            onCheckedChange={(checked) => patch({ croppingEnabled: checked })}
          />
        </div>
        {value.croppingEnabled ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MAGPIE_CROP_SIDES.map(([key, label]) => (
              <div key={key} className="flex flex-col gap-1">
                <Label htmlFor={`${id}-crop-${key}`} className="text-xs">
                  {label}
                </Label>
                <Input
                  id={`${id}-crop-${key}`}
                  type="number"
                  step="1"
                  min={0}
                  max={10000}
                  className="tabular-nums"
                  disabled={disabled}
                  value={value.cropping[key]}
                  onChange={(e) =>
                    patch({
                      cropping: {
                        ...value.cropping,
                        [key]: clampMagpieNumber(e.target.value, 0, 0, 10000),
                      },
                    })
                  }
                />
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {showLaunchParameters ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-launch-params`}>启动参数</Label>
          <Input
            id={`${id}-launch-params`}
            type="text"
            value={value.launchParameters}
            disabled={disabled}
            onChange={(e) => patch({ launchParameters: e.target.value })}
          />
        </div>
      ) : null}
    </div>
  )
}
