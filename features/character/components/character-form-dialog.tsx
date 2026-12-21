'use client'

import { CharacterFormFields } from './character-form-fields'
import { GameSelect } from '@/components/game-select'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { BusyLabel } from '@/components/ui/loading'
import { useCharacterForm } from '@/features/character/hooks/use-character-form'

import type { CharacterRecord } from '@/types/character'

type CharacterGameOption = {
  id: number
  title: string
}

type CharacterFormDialogProps = {
  open: boolean
  defaultGameId?: number
  gameOptions?: CharacterGameOption[]
  editingCharacter: CharacterRecord | null
  onClose: () => void
  onSuccess?: (targetGameId: number) => Promise<void> | void
}

function CharacterFormDialogBody({
  defaultGameId,
  gameOptions,
  editingCharacter,
  onClose,
  onSuccess,
}: Omit<CharacterFormDialogProps, 'open'>) {
  const { form, isEdit, isSubmitting, updateField, submit } = useCharacterForm({
    defaultGameId,
    editingCharacter,
    onSuccess,
    onClose,
  })

  const showGameSelect = !isEdit && Boolean(gameOptions?.length)

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !isSubmitting) {
          onClose()
        }
      }}
    >
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? '编辑角色' : '新增角色'}</DialogTitle>
          <DialogDescription className="sr-only">
            {isEdit ? '修改当前角色的资料信息' : '填写角色资料并添加到对应游戏文件夹'}
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          {showGameSelect ? (
            <div className="space-y-1.5">
              <Label>
                所属游戏 <span className="text-destructive">*</span>
              </Label>
              <GameSelect
                games={gameOptions ?? []}
                value={form.gameId}
                disabled={isSubmitting}
                onChange={(value) => updateField('gameId', value)}
              />
            </div>
          ) : null}

          <CharacterFormFields form={form} disabled={isSubmitting} onChange={updateField} />

          <DialogFooter>
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={onClose}>
              取消
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              <BusyLabel busy={isSubmitting}>保存</BusyLabel>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function CharacterFormDialog(props: CharacterFormDialogProps) {
  if (!props.open) {
    return null
  }

  return (
    <CharacterFormDialogBody
      key={`${props.editingCharacter?.id ?? 'new'}-${props.defaultGameId ?? ''}`}
      defaultGameId={props.defaultGameId}
      gameOptions={props.gameOptions}
      editingCharacter={props.editingCharacter}
      onClose={props.onClose}
      onSuccess={props.onSuccess}
    />
  )
}
