'use client'

import { DownloadIcon, Loader2Icon } from 'lucide-react'

import { CharacterBatchImportList } from './character-batch-import-list'
import { CharacterBatchImportProgress } from './character-batch-import-progress'
import { CharacterSyncModeSelect } from './character-sync-mode-select'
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
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCharacterBatchImport } from '@/features/character/hooks/use-character-batch-import'
import { formatCharacterProviderName } from '@/features/character/lib/character-format'

type CharacterBatchImportDialogProps = {
  open: boolean
  onClose: () => void
  onCompleted?: () => Promise<void> | void
}

function CharacterBatchImportDialogBody({
  onClose,
  onCompleted,
}: Omit<CharacterBatchImportDialogProps, 'open'>) {
  const ctrl = useCharacterBatchImport({ open: true, onCompleted })

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !ctrl.isImporting) {
          onClose()
        }
      }}
    >
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>导入角色</DialogTitle>
          <DialogDescription className="sr-only">
            从指定数据源为所选游戏批量导入角色信息
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>角色数据源</Label>
              <Select
                value={ctrl.activeSource || undefined}
                disabled={ctrl.isImporting || ctrl.characterProviders.length === 0}
                onValueChange={ctrl.setSelectedSource}
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={
                      ctrl.characterProviders.length > 0 ? '选择数据源' : '未开启角色数据源'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {ctrl.characterProviders.map((provider) => (
                    <SelectItem key={provider.sourceId} value={provider.sourceId}>
                      {formatCharacterProviderName(provider)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <CharacterSyncModeSelect
              value={ctrl.syncMode}
              disabled={ctrl.isImporting}
              onChange={ctrl.setSyncMode}
            />
          </div>

          <CharacterBatchImportList
            candidates={ctrl.candidates}
            filteredCandidates={ctrl.filteredCandidates}
            activeSource={ctrl.activeSource}
            keyword={ctrl.keyword}
            bindingFilter={ctrl.bindingFilter}
            statusFilter={ctrl.statusFilter}
            selectedGameIds={ctrl.selectedGameIds}
            unimportedCount={ctrl.unimportedCount}
            isLoading={ctrl.isLoading}
            isError={ctrl.isError}
            errorMessage={ctrl.errorMessage}
            disabled={ctrl.isImporting}
            onKeywordChange={ctrl.setKeyword}
            onBindingFilterChange={ctrl.setBindingFilter}
            onStatusFilterChange={ctrl.setStatusFilter}
            onToggleGame={ctrl.toggleGame}
            onSelectUnimported={ctrl.selectUnimported}
            onSelectAllFiltered={ctrl.selectAllFiltered}
            onClearSelection={ctrl.clearSelection}
            onRetry={ctrl.refetchCandidates}
          />

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-5">
            {[
              {
                label: '自动按游戏名搜索未关联 ID 的游戏',
                checked: ctrl.autoSearch,
                onChange: ctrl.setAutoSearch,
              },
              {
                label: '将角色图片保存到本地',
                checked: ctrl.saveImagesToLocal,
                onChange: ctrl.setSaveImagesToLocal,
              },
            ].map((opt) => (
              <label key={opt.label} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={opt.checked}
                  disabled={ctrl.isImporting}
                  onCheckedChange={(checked) => opt.onChange(checked === true)}
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>

          {ctrl.progress ? (
            <CharacterBatchImportProgress progress={ctrl.progress} isImporting={ctrl.isImporting} />
          ) : null}
        </div>

        <DialogFooter>
          {ctrl.isImporting ? (
            <Button
              type="button"
              variant="destructive"
              disabled={ctrl.isStopping}
              onClick={ctrl.stopImport}
            >
              {ctrl.isStopping ? (
                <>
                  <Loader2Icon className="animate-spin" />
                  正在停止...
                </>
              ) : (
                '停止导入'
              )}
            </Button>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={onClose}>
                关闭
              </Button>
              <Button
                type="button"
                disabled={!ctrl.activeSource || ctrl.selectedGameIds.length === 0}
                onClick={() => void ctrl.startImport()}
              >
                <DownloadIcon />
                开始导入
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function CharacterBatchImportDialog({
  open,
  onClose,
  onCompleted,
}: CharacterBatchImportDialogProps) {
  return open ? (
    <CharacterBatchImportDialogBody onClose={onClose} onCompleted={onCompleted} />
  ) : null
}
