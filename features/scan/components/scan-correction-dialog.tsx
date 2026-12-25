'use client'

import { PencilIcon } from 'lucide-react'
import { useId } from 'react'

import { useScanCorrection } from '../hooks/use-scan-correction'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BusyLabel } from '@/components/ui/loading'

import type { ScanCorrection, ScanErrorItem } from '../types'

type Props = {
  item: ScanErrorItem
  provider?: string
  disabled: boolean
  onRetry: (item: ScanErrorItem, correction: ScanCorrection) => void
}

export function ScanCorrectionDialog({ item, provider, disabled, onRetry }: Props) {
  const edit = useScanCorrection(item, provider)
  const id = useId()
  const canSubmit = provider && !disabled && edit.value.trim() && !edit.invalidId
  return (
    <Dialog open={edit.open} onOpenChange={edit.onOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="icon-sm"
          disabled={disabled || !provider}
          title="修改后重试"
          aria-label={`修改识别信息：${item.directory}`}
        >
          <PencilIcon aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>修改识别信息</DialogTitle>
          <DialogDescription className="break-all">{item.directory}</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (!provider || !canSubmit) return
            onRetry(item, { provider, mode: edit.mode, value: edit.value.trim() })
          }}
        >
          <div className="flex gap-2" role="group" aria-label="识别方式">
            {(['keyword', 'externalId'] as const).map((mode) => (
              <Button
                key={mode}
                type="button"
                variant={edit.mode === mode ? 'default' : 'outline'}
                aria-pressed={edit.mode === mode}
                disabled={disabled}
                onClick={() => edit.setMode(mode)}
              >
                {mode === 'keyword' ? '按名称' : '按 ID'}
              </Button>
            ))}
          </div>
          <div className="space-y-2">
            <Label htmlFor={id}>
              {edit.mode === 'keyword' ? '游戏名称' : '游戏 ID'}（{provider}）
            </Label>
            <Input
              id={id}
              required
              maxLength={256}
              disabled={disabled}
              value={edit.value}
              onChange={(event) => edit.setValue(event.target.value)}
              aria-invalid={edit.invalidId}
              aria-describedby={edit.invalidId ? id + '-error' : undefined}
            />
            {edit.invalidId && (
              <p id={id + '-error'} className="text-destructive text-sm">
                请输入有效的游戏 ID
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => edit.onOpenChange(false)}>
              取消
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              <BusyLabel busy={disabled}>修改后重试</BusyLabel>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
