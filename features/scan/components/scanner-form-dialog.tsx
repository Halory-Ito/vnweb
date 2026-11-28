'use client'

import { ScannerFormFields } from './scanner-form-fields'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import type { ScannerFormValues, ScannerItem } from '../types'

type ScannerFormDialogProps = {
  open: boolean
  mode: 'create' | 'edit'
  initialScanner: ScannerItem | null
  enabledProviders: Array<{ id: string; name: string }>
  isSaving: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: ScannerFormValues) => void
}

export function ScannerFormDialog({
  open,
  mode,
  initialScanner,
  enabledProviders,
  isSaving,
  onOpenChange,
  onSubmit,
}: ScannerFormDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSaving) {
          onOpenChange(nextOpen)
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === 'edit' ? '修改扫描目录' : '添加扫描目录'}</DialogTitle>
          <DialogDescription className="sr-only">
            配置扫描目录、元数据数据源与扫描规则
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <ScannerFormFields
            key={`${mode}-${initialScanner?.id ?? 'new'}`}
            mode={mode}
            initialScanner={initialScanner}
            enabledProviders={enabledProviders}
            isSaving={isSaving}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
