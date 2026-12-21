'use client'

import { GameSelect } from '@/components/game-select'
import { Label } from '@/components/ui/label'

import type { GameCardListItem } from '@/types'

type OstGameSelectProps = {
  value: string
  label: string
  disabled: boolean
  gameCards: Pick<GameCardListItem, 'id' | 'title'>[]
  onChange: (value: string) => void
}

export function OstGameSelect({ value, label, disabled, gameCards, onChange }: OstGameSelectProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor="ost-game">{label}</Label>
      <GameSelect
        id="ost-game"
        games={gameCards}
        disabled={disabled}
        value={value}
        onChange={onChange}
        unlinkedLabel="不关联游戏"
      />
    </div>
  )
}
