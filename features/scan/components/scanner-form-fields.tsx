'use client'

import { FolderOpenIcon, Loader2Icon } from 'lucide-react'

import { useScannerForm } from '../hooks/use-scanner-form'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'

import type { ScannerFormValues, ScannerItem } from '../types'

type ScannerFormFieldsProps = {
  mode: 'create' | 'edit'
  initialScanner: ScannerItem | null
  enabledProviders: Array<{ id: string; name: string }>
  isSaving: boolean
  onCancel: () => void
  onSubmit: (values: ScannerFormValues) => void
}

export function ScannerFormFields({
  mode,
  initialScanner,
  enabledProviders,
  isSaving,
  onCancel,
  onSubmit,
}: ScannerFormFieldsProps) {
  const form = useScannerForm({ mode, initialScanner, enabledProviders, onSubmit })

  return (
    <form onSubmit={form.handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="scanner-directory" required>
          扫描目录
        </Label>
        <div className="flex gap-2">
          <Input
            id="scanner-directory"
            value={form.directory}
            onChange={(event) => form.setDirectory(event.target.value)}
            placeholder="例如 D:\Games\Galgame"
            className="flex-1"
            disabled={isSaving}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="shrink-0"
            disabled={isSaving || form.isPicking}
            onClick={() => void form.handlePickDirectory()}
            aria-label="选择目录"
          >
            {form.isPicking ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <FolderOpenIcon className="size-4" />
            )}
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="scanner-provider" required>
          数据源
        </Label>
        <Select value={form.provider} onValueChange={form.setProvider} disabled={isSaving}>
          <SelectTrigger id="scanner-provider" className="w-full">
            <SelectValue placeholder="暂无可用数据源" />
          </SelectTrigger>
          <SelectContent>
            {form.providerOptions.map((item) => (
              <SelectItem key={item.id} value={item.id} disabled={item.disabled}>
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="scanner-mode" required>
          扫描模式
        </Label>
        <Select value={form.scanMode} onValueChange={form.setScanMode} disabled={isSaving}>
          <SelectTrigger id="scanner-mode" className="w-full">
            <SelectValue placeholder="选择扫描模式" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0">层级扫描</SelectItem>
            <SelectItem value="1">可执行文件扫描</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {form.scanMode === '0' ? (
        <div className="space-y-2">
          <Label htmlFor="scanner-level" required>
            扫描层级
          </Label>
          <Input
            id="scanner-level"
            type="number"
            min={0}
            step={1}
            value={form.scanLevel}
            onChange={(event) => form.setScanLevel(event.target.value)}
            placeholder="默认 0（首层子目录）"
            disabled={isSaving}
          />
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="scanner-exclude-dirs">排除目录</Label>
        <Input
          id="scanner-exclude-dirs"
          value={form.excludeDirs}
          onChange={(event) => form.setExcludeDirs(event.target.value)}
          placeholder="多个目录名或路径用逗号分隔"
          disabled={isSaving}
        />
      </div>

      {form.canDownloadCharacters ? (
        <div className="bg-muted/40 flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
          <Label htmlFor="scanner-download-characters" className="cursor-pointer">
            下载角色信息
          </Label>
          <Switch
            id="scanner-download-characters"
            checked={form.downloadCharacters}
            onCheckedChange={form.setDownloadCharacters}
            disabled={isSaving}
          />
        </div>
      ) : null}

      <DialogFooter className="flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          disabled={isSaving}
          onClick={onCancel}
          className="w-full sm:w-auto"
        >
          取消
        </Button>
        <Button
          type="submit"
          variant="outline"
          disabled={isSaving || form.providerOptions.length === 0}
          className="w-full sm:w-auto"
        >
          {isSaving ? (
            <>
              <Loader2Icon className="size-4 animate-spin" />
              保存中...
            </>
          ) : (
            '保存'
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}
