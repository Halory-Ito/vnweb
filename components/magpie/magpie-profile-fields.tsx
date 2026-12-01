'use client'

import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react'
import { useId, useState } from 'react'

import { MagpieProfileAdvancedFields } from '@/components/magpie/magpie-profile-advanced-fields'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DEFAULT_MAGPIE_SCALING_MODES,
  MAGPIE_AUTO_SCALE_OPTIONS,
  MAGPIE_CAPTURE_METHOD_OPTIONS,
  MAGPIE_MULTI_MONITOR_OPTIONS,
} from '@/lib/settings/magpie-settings'

import type {
  MagpieAutoScale,
  MagpieCaptureMethod,
  MagpieMultiMonitorUsage,
  MagpieProfileConfig,
  MagpieScalingModeItem,
} from '@/types/magpie'

type MagpieProfileFieldsProps = {
  value: MagpieProfileConfig
  scalingModes?: MagpieScalingModeItem[]
  onChange: (next: MagpieProfileConfig) => void
  disabled?: boolean
  showAutoScale?: boolean
  showLaunchParameters?: boolean
}

export function MagpieProfileFields({
  value,
  scalingModes = DEFAULT_MAGPIE_SCALING_MODES,
  onChange,
  disabled = false,
  showAutoScale = false,
  showLaunchParameters = false,
}: MagpieProfileFieldsProps) {
  const id = useId()
  const [showAdvanced, setShowAdvanced] = useState(false)

  const hasCurrentScalingMode =
    value.scalingMode === -1 || scalingModes.some((item) => item.index === value.scalingMode)

  const patchProfile = (patch: Partial<MagpieProfileConfig>) => {
    onChange({ ...value, ...patch })
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-scaling-mode`}>缩放模式</Label>
          <Select
            value={String(value.scalingMode)}
            disabled={disabled}
            onValueChange={(nextValue) => patchProfile({ scalingMode: Number(nextValue) })}
          >
            <SelectTrigger id={`${id}-scaling-mode`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="-1">原样（不缩放）</SelectItem>
              {scalingModes.map((mode) => (
                <SelectItem key={mode.index} value={String(mode.index)}>
                  {mode.name}
                </SelectItem>
              ))}
              {!hasCurrentScalingMode ? (
                <SelectItem value={String(value.scalingMode)}>
                  {`模式 #${value.scalingMode}`}
                </SelectItem>
              ) : null}
            </SelectContent>
          </Select>
        </div>

        {showAutoScale ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${id}-auto-scale`}>自动缩放</Label>
            <Select
              value={String(value.autoScale)}
              disabled={disabled}
              onValueChange={(nextValue) =>
                patchProfile({ autoScale: Number(nextValue) as MagpieAutoScale })
              }
            >
              <SelectTrigger id={`${id}-auto-scale`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MAGPIE_AUTO_SCALE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={String(option.value)}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-capture-method`}>捕获方式</Label>
          <Select
            value={String(value.captureMethod)}
            disabled={disabled}
            onValueChange={(nextValue) =>
              patchProfile({ captureMethod: Number(nextValue) as MagpieCaptureMethod })
            }
          >
            <SelectTrigger id={`${id}-capture-method`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MAGPIE_CAPTURE_METHOD_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={String(option.value)}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-multi-monitor`}>多显示器</Label>
          <Select
            value={String(value.multiMonitorUsage)}
            disabled={disabled}
            onValueChange={(nextValue) =>
              patchProfile({ multiMonitorUsage: Number(nextValue) as MagpieMultiMonitorUsage })
            }
          >
            <SelectTrigger id={`${id}-multi-monitor`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MAGPIE_MULTI_MONITOR_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={String(option.value)}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => setShowAdvanced((prev) => !prev)}
        >
          {showAdvanced ? (
            <ChevronUpIcon className="size-4" />
          ) : (
            <ChevronDownIcon className="size-4" />
          )}
          高级参数
        </Button>
      </div>

      {showAdvanced ? (
        <MagpieProfileAdvancedFields
          value={value}
          onChange={onChange}
          disabled={disabled}
          showLaunchParameters={showLaunchParameters}
        />
      ) : null}
    </div>
  )
}
