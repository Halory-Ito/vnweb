'use client'

import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CHARACTER_SYNC_MODE_OPTIONS } from '@/features/character/lib/character-format'

import type { CharacterSyncMode } from '@/types/character'

type CharacterSyncModeSelectProps = {
  value: CharacterSyncMode
  disabled: boolean
  onChange: (value: CharacterSyncMode) => void
}

export function CharacterSyncModeSelect({
  value,
  disabled,
  onChange,
}: CharacterSyncModeSelectProps) {
  return (
    <div className="space-y-1.5">
      <Label>同步方式</Label>
      <Select
        value={value}
        disabled={disabled}
        onValueChange={(next) => onChange(next as CharacterSyncMode)}
      >
        <SelectTrigger className="w-full" aria-label="选择角色同步方式">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {CHARACTER_SYNC_MODE_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
