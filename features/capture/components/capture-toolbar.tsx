'use client'

import { MonitorUpIcon, SquareIcon, RefreshCwIcon, CropIcon } from 'lucide-react'

import { CaptureSettingsDialog } from './capture-settings-dialog'
import { GameSelect } from '@/components/game-select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import type { useCaptureSettings } from '../hooks/use-capture-settings'
import type { useCaptureShortcuts } from '../hooks/use-capture-shortcuts'
import type { useWindowCrop } from '../hooks/use-window-crop'

export function CaptureToolbar({
  shortcuts,
  crop,
  isCapturing,
  onStart,
  preferences,
  onStop,
}: {
  shortcuts: ReturnType<typeof useCaptureShortcuts>
  crop: ReturnType<typeof useWindowCrop>
  isCapturing: boolean
  onStart: () => void
  preferences: ReturnType<typeof useCaptureSettings>
  onStop: () => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {!isCapturing && (
        <>
          {shortcuts.games.isError || shortcuts.saved.isError ? (
            <Button
              variant="outline"
              size="icon"
              aria-label="重新加载快捷方式"
              title="重新加载快捷方式"
              onClick={() => {
                void shortcuts.games.refetch()
                void shortcuts.saved.refetch()
              }}
            >
              <RefreshCwIcon />
            </Button>
          ) : (
            <GameSelect
              addButton
              games={shortcuts.choices}
              value=""
              placeholder="添加游戏快捷方式"
              loading={shortcuts.games.isLoading || shortcuts.saved.isLoading}
              disabled={shortcuts.busy}
              onChange={shortcuts.add}
            />
          )}
        </>
      )}
      {crop.source && (
        <Button
          type="button"
          size="icon"
          aria-label="隐藏标题栏"
          title={crop.enabled ? '显示标题栏' : '隐藏标题栏'}
          variant={crop.enabled ? 'default' : 'outline'}
          aria-pressed={crop.enabled}
          onClick={crop.toggle}
        >
          <CropIcon />
        </Button>
      )}
      {crop.enabled && (
        <label className="flex items-center gap-1 text-sm">
          <Input
            aria-label="顶部裁剪高度（像素）"
            className="h-9 w-20"
            type="number"
            min={0}
            max={crop.max}
            value={crop.top}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => crop.setManual(Number(e.target.value))}
          />
          px
        </label>
      )}
      {isCapturing ? (
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="停止捕获"
          title="停止捕获"
          onClick={onStop}
        >
          <SquareIcon />
        </Button>
      ) : (
        <>
          <CaptureSettingsDialog preferences={preferences} disabled={shortcuts.launching} />
          {preferences.settings.mode === 'game' ? (
            <GameSelect
              games={shortcuts.games.data ?? []}
              value=""
              placeholder="开始捕获"
              loading={shortcuts.games.isLoading}
              disabled={shortcuts.launching}
              startButton
              onChange={(id) => {
                if (id) shortcuts.start(id)
              }}
            />
          ) : (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="开始捕获"
              title="开始捕获"
              disabled={shortcuts.launching}
              onClick={onStart}
            >
              <MonitorUpIcon />
            </Button>
          )}
        </>
      )}
    </div>
  )
}
