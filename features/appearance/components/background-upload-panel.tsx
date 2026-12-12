import { useId, useState } from 'react'

import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group'
import { BusyLabel } from '@/components/ui/loading'
import {
  BACKGROUND_NAME_MAX_LENGTH,
  getBackgroundImageExtension,
  isValidBackgroundName,
} from '@/lib/settings/background-upload-name'

import type { BackgroundUploadTarget } from '@/lib/settings/background-settings'

export function BackgroundUploadPanel({
  target,
  isSaving,
  onCancel,
  onUpload,
}: {
  target: BackgroundUploadTarget
  isSaving: boolean
  onCancel: () => void
  onUpload: (file: File, name: string) => void
}) {
  const id = useId()
  const [file, setFile] = useState<File | null>(null)
  const [name, setName] = useState('')
  const isValid = isValidBackgroundName(name.trim())

  function selectFile(nextFile: File | null) {
    setFile(nextFile)
    const originalName = nextFile?.name.replace(/\.[^.]+$/, '').trim() ?? ''
    setName(isValidBackgroundName(originalName) ? originalName : '')
  }

  return (
    <form
      className="flex min-h-0 min-w-0 flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (file && isValid && !isSaving) onUpload(file, name.trim())
      }}
    >
      <FieldGroup className="min-h-0 gap-4 overflow-y-auto p-1">
        <Field data-disabled={isSaving}>
          <FieldLabel htmlFor={`${id}-file`}>图片文件</FieldLabel>
          <Input
            id={`${id}-file`}
            type="file"
            accept="image/*"
            disabled={isSaving}
            onChange={(event) => selectFile(event.currentTarget.files?.[0] ?? null)}
          />
        </Field>
        {file ? (
          <Field data-disabled={isSaving} data-invalid={!isValid}>
            <FieldLabel htmlFor={`${id}-name`}>文件名</FieldLabel>
            <InputGroup>
              <InputGroupAddon>
                <InputGroupText>{target}-</InputGroupText>
              </InputGroupAddon>
              <InputGroupInput
                id={`${id}-name`}
                value={name}
                maxLength={BACKGROUND_NAME_MAX_LENGTH}
                disabled={isSaving}
                placeholder="留空则使用时间戳"
                aria-invalid={!isValid}
                aria-describedby={!isValid ? `${id}-error` : undefined}
                onChange={(event) => setName(event.target.value)}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupText>{getBackgroundImageExtension(file.name, file.type)}</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
            {!isValid ? (
              <FieldError id={`${id}-error`}>仅支持文字、数字、空格、连字符和下划线。</FieldError>
            ) : null}
          </Field>
        ) : null}
      </FieldGroup>
      <DialogFooter className="shrink-0">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
          取消
        </Button>
        <Button type="submit" disabled={!file || !isValid || isSaving}>
          <BusyLabel busy={isSaving}>上传并设为背景</BusyLabel>
        </Button>
      </DialogFooter>
    </form>
  )
}
