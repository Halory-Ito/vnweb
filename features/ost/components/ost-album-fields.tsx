'use client'

import { OstCoverField } from './ost-cover-field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function OstAlbumFields({
  id,
  name,
  cover,
  disabled,
  onChange,
}: {
  id: string
  name: string
  cover: string
  disabled: boolean
  onChange: (patch: Partial<{ name: string; cover: string }>) => void
}) {
  return (
    <div className="space-y-4">
      <div className="grid min-w-0 gap-2">
        <Label htmlFor={`${id}-name`}>OST 名称</Label>
        <Input
          id={`${id}-name`}
          value={name}
          disabled={disabled}
          onChange={(event) => onChange({ name: event.target.value })}
          placeholder="输入 OST 名称"
        />
      </div>
      <OstCoverField
        id={`${id}-cover`}
        value={cover}
        disabled={disabled}
        onChange={(nextCover) => onChange({ cover: nextCover })}
      />
    </div>
  )
}
