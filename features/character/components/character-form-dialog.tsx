'use client'

import { Loader2Icon } from 'lucide-react'

import { CharacterFormFields } from './character-form-fields'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
              <Select
                value={form.gameId || undefined}
                disabled={isSubmitting}
                onValueChange={(value) => updateField('gameId', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="请选择游戏" />
                </SelectTrigger>
                <SelectContent>
                  {gameOptions?.map((game) => (
                    <SelectItem key={game.id} value={String(game.id)}>
                      {game.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <CharacterFormFields form={form} disabled={isSubmitting} onChange={updateField} />

          <DialogFooter>
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={onClose}>
              取消
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2Icon className="animate-spin" />
                  保存中...
                </>
              ) : (
                '保存'
              )}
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
