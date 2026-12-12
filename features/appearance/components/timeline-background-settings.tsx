'use client'

import { Flower2Icon, LeafIcon, SnowflakeIcon, SunIcon } from 'lucide-react'

import { BackgroundImageDialog } from './background-image-dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { BusyLabel } from '@/components/ui/loading'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { buildGameImagePreviewUrl } from '@/lib/game-image-preview'
import {
  TIMELINE_BACKGROUND_MODE_OPTIONS,
  TIMELINE_SEASON_OPTIONS,
  type TimelineBackgroundMode,
  type TimelineSeason,
  type TimelineSeasonBackgrounds,
} from '@/lib/settings/background-settings'

const SEASON_ICONS: Record<TimelineSeason, typeof SunIcon> = {
  spring: Flower2Icon,
  summer: SunIcon,
  autumn: LeafIcon,
  winter: SnowflakeIcon,
}

type TimelineBackgroundSettingsProps = {
  mode: TimelineBackgroundMode
  seasons: TimelineSeasonBackgrounds
  clearingSeason: TimelineSeason | null
  onModeChange: (mode: TimelineBackgroundMode) => void
  onSaveSeasonImage: (season: TimelineSeason, url: string) => Promise<void>
  onClearSeasonImage: (season: TimelineSeason) => Promise<void>
}

export function TimelineBackgroundSettings({
  mode,
  seasons,
  clearingSeason,
  onModeChange,
  onSaveSeasonImage,
  onClearSeasonImage,
}: TimelineBackgroundSettingsProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Label htmlFor="timeline-background-mode">时间线背景</Label>
        <Select
          value={mode}
          onValueChange={(value) => onModeChange(value as TimelineBackgroundMode)}
        >
          <SelectTrigger id="timeline-background-mode">
            <SelectValue placeholder="选择时间线背景模式" />
          </SelectTrigger>
          <SelectContent>
            {TIMELINE_BACKGROUND_MODE_OPTIONS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {mode === 'season' ? (
        <div className="space-y-3">
          {TIMELINE_SEASON_OPTIONS.map(({ value: season, label }) => {
            const Icon = SEASON_ICONS[season]
            const path = seasons[season]
            const filename = path.split('?')[0].split('/').pop()
            const previewUrl = path ? buildGameImagePreviewUrl(path) : ''
            const isClearing = clearingSeason === season

            return (
              <div key={season} className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm">
                  <Icon aria-hidden="true" className="text-muted-foreground size-4 shrink-0" />
                  <span>{label}</span>
                </div>
                <div className="ml-auto flex max-w-full min-w-0 items-center justify-end gap-2">
                  {previewUrl ? (
                    <img
                      key={previewUrl}
                      src={previewUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-7 w-12 shrink-0 rounded-sm border object-cover"
                      onError={({ currentTarget }) => {
                        currentTarget.hidden = true
                      }}
                    />
                  ) : null}
                  {filename ? (
                    <span
                      title={filename}
                      className="text-muted-foreground max-w-36 min-w-0 truncate text-sm sm:max-w-48"
                    >
                      {filename}
                    </span>
                  ) : null}
                  {path ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isClearing}
                      onClick={() => void onClearSeasonImage(season)}
                    >
                      <BusyLabel busy={isClearing}>清除</BusyLabel>
                    </Button>
                  ) : null}
                  <BackgroundImageDialog
                    target={`season-${season}`}
                    targetLabel={`时间线${label}`}
                    triggerLabel={path ? '重新选择' : '选择图片'}
                    triggerSize="sm"
                    onSave={(url) => onSaveSeasonImage(season, url)}
                  />
                </div>
              </div>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
