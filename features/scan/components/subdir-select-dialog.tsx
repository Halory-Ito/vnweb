'use client'

import { useSubdirSelect } from '../hooks/use-subdir-select'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'

type SubdirSelectDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  scannerId: number
  onConfirm: (selectedPaths: string[]) => void
}

function SubdirSelectBody({
  scannerId,
  onOpenChange,
  onConfirm,
}: Omit<SubdirSelectDialogProps, 'open'>) {
  const state = useSubdirSelect(scannerId)

  const handleConfirm = () => {
    onConfirm(Array.from(state.selectedPaths))
    onOpenChange(false)
  }

  return (
    <div className="space-y-3">
      <Input
        value={state.filterText}
        onChange={(event) => state.setFilterText(event.target.value)}
        placeholder="搜索目录名称..."
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={state.filteredSubdirs.length === 0}
          onClick={state.selectFiltered}
        >
          {state.normalizedFilter ? '全选匹配' : '全选'}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={state.filteredSubdirs.length === 0}
          onClick={state.deselectFiltered}
        >
          {state.normalizedFilter ? '取消匹配' : '全不选'}
        </Button>
        <Badge variant="outline" className="tabular-nums">
          {state.countLabel}
        </Badge>
      </div>

      <div className="max-h-64 overflow-y-auto rounded-md border p-2">
        {state.isLoading ? (
          <div className="space-y-2 py-1">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full rounded" />
            ))}
          </div>
        ) : state.isError ? (
          <div className="flex flex-wrap items-center justify-center gap-3 py-6">
            <span className="text-destructive text-sm">{state.errorMessage}</span>
            <Button type="button" variant="outline" size="sm" onClick={state.refetch}>
              重试
            </Button>
          </div>
        ) : state.filteredSubdirs.length === 0 ? (
          <div className="text-muted-foreground py-6 text-center text-sm">暂无子目录</div>
        ) : (
          <div className="space-y-1">
            {state.filteredSubdirs.map((subdir) => (
              <label
                key={subdir.path}
                className="hover:bg-accent flex cursor-pointer items-center gap-2.5 rounded px-2 py-1.5"
              >
                <Checkbox
                  checked={state.selectedPaths.has(subdir.path)}
                  onCheckedChange={() => state.togglePath(subdir.path)}
                />
                <span className="min-w-0 flex-1 truncate text-sm" title={subdir.path}>
                  {subdir.name}
                </span>
                {subdir.hasExe ? (
                  <Badge variant="outline" className="text-xs">
                    EXE
                  </Badge>
                ) : null}
              </label>
            ))}
          </div>
        )}
      </div>

      <DialogFooter className="flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
          className="w-full sm:w-auto"
        >
          取消
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={state.selectedPaths.size === 0 || state.isLoading}
          onClick={handleConfirm}
          className="w-full sm:w-auto"
        >
          扫描选中目录
        </Button>
      </DialogFooter>
    </div>
  )
}

export default function SubdirSelectDialog({
  open,
  onOpenChange,
  scannerId,
  onConfirm,
}: SubdirSelectDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>选择子目录</DialogTitle>
          <DialogDescription className="sr-only">选择要扫描的子目录</DialogDescription>
        </DialogHeader>
        {open && scannerId > 0 ? (
          <SubdirSelectBody
            key={scannerId}
            scannerId={scannerId}
            onOpenChange={onOpenChange}
            onConfirm={onConfirm}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
