'use client'
import { useBulkMetadata, type MergeStrategy } from '../../hooks/use-bulk-metadata'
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
import { BusyLabel } from '@/components/ui/loading'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
type BulkUpdateDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  gameIds: string[]
}

export default function GameBulkUpdateMetadataDialog({
  open,
  onOpenChange,
  gameIds,
}: BulkUpdateDialogProps) {
  const {
    enabledProviders,
    activeProvider,
    setProvider,
    strategy,
    setStrategy,
    queryText,
    setQueryText,
    isUpdating,
    selectedFields,
    selectedFieldKeys,
    handleToggleField,
    handleSelectAllFields,
    handleClearAllFields,
    handleInvertFields,
    handleSubmit,
    availableFields,
  } = useBulkMetadata(gameIds, onOpenChange)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>批量更新元数据</DialogTitle>
          <DialogDescription className="sr-only">
            从指定数据源批量更新所选游戏的元数据
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <div className="text-sm font-medium">指定数据源</div>
              <Select
                value={activeProvider || undefined}
                disabled={isUpdating || enabledProviders.length === 0}
                onValueChange={(value) => setProvider(value)}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={enabledProviders.length > 0 ? '选择数据源' : '未开启数据源'}
                  />
                </SelectTrigger>
                <SelectContent>
                  {enabledProviders.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <div className="text-sm font-medium">合并策略</div>
              <Select
                value={strategy}
                onValueChange={(value) => setStrategy(value as MergeStrategy)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择策略" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="replace">替换</SelectItem>
                  <SelectItem value="merge">合并</SelectItem>
                  <SelectItem value="append">追加</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-sm font-medium">查询关键词或 ID</div>
            <Input
              value={queryText}
              onChange={(event) => setQueryText(event.target.value)}
              placeholder="可选：输入关键词或 ID（留空则按各游戏名称查询）"
            />
          </div>

          <div className="space-y-2 rounded-md border p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-medium">
                选择要更新的字段（已选 {selectedFieldKeys.length} 项）
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" size="sm" variant="outline" onClick={handleSelectAllFields}>
                  全选
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={handleInvertFields}>
                  反选
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={handleClearAllFields}>
                  全不选
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
              {availableFields.map((field) => (
                <label key={field.key} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={Boolean(selectedFields[field.key])}
                    onCheckedChange={(checked) => handleToggleField(field.key, Boolean(checked))}
                  />
                  <span>{field.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            type="button"
            disabled={isUpdating || !activeProvider}
            onClick={() => void handleSubmit()}
          >
            <BusyLabel busy={isUpdating}>批量更新</BusyLabel>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
