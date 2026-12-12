'use client'

import { Gamepad2Icon } from 'lucide-react'

import { useScanSelection } from '../hooks/use-scan-review'
import { getProviderDisplayName } from '../lib/scan-helpers'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { BusyLabel } from '@/components/ui/loading'
import { buildGameImagePreviewUrl } from '@/lib/game-image-preview'

import type { ScanPreviewItem } from '../types'

type Props = {
  items: ScanPreviewItem[]
  onConfirm: (ids: string[]) => void
  onCancel: () => void
  pending: boolean
}

export function ScanPreviewDialog({ items, onConfirm, onCancel, pending }: Props) {
  const { selected, allSelected, canSelect, toggle, toggleAll } = useScanSelection(items)
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onCancel()
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={!pending}
        className="flex max-h-[85dvh] min-w-0 flex-col sm:max-w-3xl"
      >
        <DialogHeader>
          <DialogTitle>确认导入游戏</DialogTitle>
        </DialogHeader>
        <div className="flex items-center justify-between gap-2 text-sm">
          <label className="flex items-center gap-2">
            <Checkbox
              checked={selected.size && !allSelected ? 'indeterminate' : canSelect && allSelected}
              disabled={pending || !canSelect}
              onCheckedChange={toggleAll}
            />
            全选
          </label>
          <span>
            已选 {selected.size} / 共 {items.length} 款
          </span>
        </div>
        <ul className="divide-border/60 min-h-0 divide-y overflow-y-auto">
          {items.map((item) => (
            <li
              key={item.id}
              className="[contain-intrinsic-size:auto_6rem] [content-visibility:auto]"
            >
              <label className="flex min-w-0 items-center gap-3 py-3 pr-2">
                <Checkbox
                  disabled={pending || item.status !== 'matched'}
                  checked={selected.has(item.id)}
                  onCheckedChange={() => toggle(item.id)}
                  aria-label={item.name}
                />
                {item.cover ? (
                  <img
                    className="h-16 w-12 shrink-0 rounded object-cover"
                    src={buildGameImagePreviewUrl(item.cover)}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <Gamepad2Icon className="text-muted-foreground h-16 w-12 shrink-0 p-2" />
                )}
                <span className="block min-w-0 flex-1 space-y-1 text-sm">
                  <span className="block font-medium wrap-anywhere">{item.name}</span>
                  <span className="text-muted-foreground block text-xs wrap-anywhere">
                    {item.directory}
                  </span>
                  <span className="flex flex-wrap gap-x-3 text-xs">
                    <span>{getProviderDisplayName(item.provider)}</span>
                    {item.status === 'failed' ? (
                      <span className="text-destructive wrap-anywhere">
                        {item.error || '匹配失败'}
                      </span>
                    ) : item.status === 'existing' ? (
                      <span className="text-muted-foreground">已存在</span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400">匹配成功</span>
                    )}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button variant="outline" disabled={pending} onClick={onCancel}>
            取消
          </Button>
          <Button disabled={pending || !selected.size} onClick={() => onConfirm([...selected])}>
            <BusyLabel busy={pending}>{`确认导入（${selected.size}）`}</BusyLabel>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
