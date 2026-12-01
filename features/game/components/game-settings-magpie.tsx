'use client'

import { Loader2 } from 'lucide-react'
import { useId } from 'react'

import { useGameMagpieSettings } from '../hooks/use-game-magpie-settings'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import type { GameDetail } from '@/types'
import type { GameMagpieLaunchMode } from '@/types/magpie'

export function GameSettingsMagpie({ game }: { game: GameDetail }) {
  const id = useId()
  const mgr = useGameMagpieSettings(game)

  return (
    <form className="flex flex-col gap-4" onSubmit={mgr.handleSubmit}>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-launch`}>是否为当前游戏开启 Magpie</Label>
        <Select
          value={mgr.launchMode}
          disabled={mgr.isSaving}
          onValueChange={(value) => mgr.setLaunchMode(value as GameMagpieLaunchMode)}
        >
          <SelectTrigger id={`${id}-launch`} className="w-full sm:max-w-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {mgr.launchModeOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap items-center justify-start gap-2 pt-1">
        <Button type="submit" variant="outline" disabled={mgr.isSaving}>
          {mgr.isSaving ? <Loader2 className="animate-spin" /> : '保存'}
        </Button>
      </div>
    </form>
  )
}
