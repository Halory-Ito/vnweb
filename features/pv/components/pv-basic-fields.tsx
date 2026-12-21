import { GameSelect } from '@/components/game-select'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

import type { GameOption, PvFormState } from '../types'

type Props = {
  search?: React.ReactNode
  gameOptions: GameOption[]
  form: PvFormState
  onGameIdChange: (value: string) => void
  onNameChange: (value: string) => void
  onUrlChange?: (value: string) => void
}

export function PvBasicFields({
  search,
  gameOptions,
  form,
  onGameIdChange,
  onNameChange,
  onUrlChange,
}: Props) {
  return (
    <FieldGroup className="gap-3">
      <Field>
        <FieldLabel htmlFor="pv-game">游戏</FieldLabel>
        <div className="flex min-w-0 items-center gap-2">
          <div className="min-w-0 flex-1">
            <GameSelect
              id="pv-game"
              games={gameOptions}
              value={form.gameId}
              onChange={onGameIdChange}
            />
          </div>
          {search}
        </div>
      </Field>
      <Field>
        <FieldLabel htmlFor="pv-name">PV 名称</FieldLabel>
        <Input
          id="pv-name"
          value={form.name}
          onChange={(event) => onNameChange(event.target.value)}
        />
      </Field>
      {onUrlChange && (
        <Field>
          <FieldLabel htmlFor="pv-url">PV 链接</FieldLabel>
          <Input
            id="pv-url"
            value={form.url}
            onChange={(event) => onUrlChange(event.target.value)}
          />
        </Field>
      )}
    </FieldGroup>
  )
}
