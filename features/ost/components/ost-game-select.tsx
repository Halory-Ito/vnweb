'use client'

import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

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
      <Select disabled={disabled} value={value} onValueChange={onChange}>
        <SelectTrigger id="ost-game" className="w-full">
          <SelectValue placeholder="不关联游戏" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="0">不关联游戏</SelectItem>
            {gameCards.map((game) => (
              <SelectItem key={game.id} value={String(game.id)}>
                {game.title}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}
