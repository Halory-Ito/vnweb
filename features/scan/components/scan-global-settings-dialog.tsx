'use client'

import { FolderOpenIcon, Loader2Icon, XIcon } from 'lucide-react'

import { useGlobalExcludeSettings } from '../hooks/use-global-exclude-settings'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BusyLabel, LoadingRows } from '@/components/ui/loading'

type ScanGlobalSettingsDialogProps = {
  loading: boolean
  failed: boolean
  onRetry: () => void
  open: boolean
  excludePaths: string[]
  isSaving: boolean
  onOpenChange: (open: boolean) => void
  onSave: (nextPaths: string[]) => void
}

function GlobalSettingsBody({
  excludePaths,
  isSaving,
  onOpenChange,
  onSave,
}: Omit<ScanGlobalSettingsDialogProps, 'open' | 'loading' | 'failed' | 'onRetry'>) {
  const state = useGlobalExcludeSettings(excludePaths)

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="global-exclude-path">全局排除路径</Label>
        <div className="flex gap-2">
          <Input
            id="global-exclude-path"
            value={state.inputValue}
            onChange={(event) => state.setInputValue(event.target.value)}
            onKeyDown={state.handleKeyDown}
            placeholder="输入目录名或完整路径"
            className="flex-1"
            disabled={isSaving}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="shrink-0"
            disabled={isSaving || state.isPicking}
            onClick={() => void state.handlePickDirectory()}
            aria-label="选择排除目录"
          >
            {state.isPicking ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <FolderOpenIcon className="size-4" />
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isSaving || !state.inputValue.trim()}
            onClick={state.handleAdd}
            className="shrink-0"
          >
            添加
          </Button>
        </div>
      </div>

      <div className="max-h-56 overflow-y-auto rounded-md border">
        {state.draftPaths.length === 0 ? (
          <div className="text-muted-foreground py-6 text-center text-sm">暂无排除路径</div>
        ) : (
          <div className="divide-border/60 divide-y px-3">
            {state.draftPaths.map((item) => (
              <div key={item} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className="min-w-0 flex-1 truncate" title={item}>
                  {item}
                </span>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  disabled={isSaving}
                  onClick={() => state.handleRemove(item)}
                  aria-label="删除排除路径"
                  className="text-muted-foreground hover:text-destructive shrink-0"
                >
                  <XIcon className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <DialogFooter className="flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          disabled={isSaving}
          onClick={() => onOpenChange(false)}
          className="w-full sm:w-auto"
        >
          取消
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isSaving}
          onClick={() => onSave(state.draftPaths)}
          className="w-full sm:w-auto"
        >
          <BusyLabel busy={isSaving}>保存</BusyLabel>
        </Button>
      </DialogFooter>
    </div>
  )
}

export function ScanGlobalSettingsDialog({
  open,
  loading,
  failed,
  onRetry,
  excludePaths,
  isSaving,
  onOpenChange,
  onSave,
}: ScanGlobalSettingsDialogProps) {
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
          <DialogTitle>全局设置</DialogTitle>
          <DialogDescription className="sr-only">
            配置扫描的全局选项，例如全局排除路径
          </DialogDescription>
        </DialogHeader>
        {loading ? (
          <LoadingRows />
        ) : failed ? (
          <Button variant="outline" onClick={onRetry}>
            重新读取扫描设置
          </Button>
        ) : open ? (
          <GlobalSettingsBody
            key={excludePaths.join('\0')}
            excludePaths={excludePaths}
            isSaving={isSaving}
            onOpenChange={onOpenChange}
            onSave={onSave}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
