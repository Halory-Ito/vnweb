import {
  AlignVerticalSpaceAroundIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  Columns3Icon,
  ImageIcon,
} from 'lucide-react'
import { useId } from 'react'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  TIMELINE_BACKGROUND_MODE_OPTIONS,
  type TimelineBackgroundMode,
} from '@/lib/settings/background-settings'

type RecordTimelineControlsProps = {
  orientation: 'vertical' | 'horizontal'
  onOrientationChange: (value: string) => void
  showCovers: boolean
  onShowCoversChange: (show: boolean) => void
  backgroundMode: TimelineBackgroundMode
  onBackgroundModeChange: (mode: TimelineBackgroundMode) => void
  scrollEdges: { before: boolean; after: boolean }
  onScrollByDay: (direction: 'left' | 'right') => void
}

export function RecordTimelineControls({
  orientation,
  onOrientationChange,
  showCovers,
  onShowCoversChange,
  backgroundMode,
  onBackgroundModeChange,
  scrollEdges,
  onScrollByDay,
}: RecordTimelineControlsProps) {
  const switchId = useId()

  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <div className="flex items-center gap-2">
        <Switch id={switchId} checked={showCovers} onCheckedChange={onShowCoversChange} size="sm" />
        <Label htmlFor={switchId} className="whitespace-nowrap">
          显示封面
        </Label>
      </div>
      <Select
        value={backgroundMode}
        onValueChange={(value) => onBackgroundModeChange(value as TimelineBackgroundMode)}
      >
        <SelectTrigger size="sm" aria-label="时间线背景模式">
          <ImageIcon aria-hidden="true" className="size-3.5" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {TIMELINE_BACKGROUND_MODE_OPTIONS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <ToggleGroup
        type="single"
        value={orientation}
        onValueChange={onOrientationChange}
        aria-label="时间线布局"
        variant="outline"
        size="sm"
      >
        <ToggleGroupItem value="vertical">
          <AlignVerticalSpaceAroundIcon />
          垂直
        </ToggleGroupItem>
        <ToggleGroupItem value="horizontal">
          <Columns3Icon />
          水平
        </ToggleGroupItem>
      </ToggleGroup>
      {orientation === 'horizontal' ? (
        <div className="flex items-center gap-1" role="group" aria-label="水平滚动">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="向左滚动"
            title="向左滚动"
            disabled={!scrollEdges.before}
            onClick={() => onScrollByDay('left')}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="向右滚动"
            title="向右滚动"
            disabled={!scrollEdges.after}
            onClick={() => onScrollByDay('right')}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      ) : null}
    </div>
  )
}
