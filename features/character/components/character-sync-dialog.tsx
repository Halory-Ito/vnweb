'use client'

import { Loader2Icon } from 'lucide-react'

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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCharacterSync } from '@/features/character/hooks/use-character-sync'
import { formatCharacterProviderName } from '@/features/character/lib/character-format'

import type { CharacterGameBinding } from '@/types/character'

type CharacterSyncDialogProps = {
  open: boolean
  gameId: number | null
  gameTitle?: string
  initialBindings?: CharacterGameBinding[]
  onSynced?: () => Promise<void> | void
  onClose: () => void
}

export function CharacterSyncDialog({
  open,
  gameId,
  gameTitle,
  initialBindings,
  onSynced,
  onClose,
}: CharacterSyncDialogProps) {
  const sync = useCharacterSync({
    open,
    gameId,
    initialBindings,
    onSynced,
    onClose,
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !sync.isSyncing) {
          onClose()
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>同步角色信息</DialogTitle>
          <DialogDescription className={gameTitle ? undefined : 'sr-only'}>
            {gameTitle || '选择角色数据来源并填写游戏 ID，用于同步角色信息'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label>角色数据来源</Label>
            <Select
              value={sync.activeSource || undefined}
              disabled={sync.isSyncing || sync.characterProviders.length === 0}
              onValueChange={sync.setSelectedSource}
            >
              <SelectTrigger className="w-full">
                <SelectValue
                  placeholder={sync.characterProviders.length > 0 ? '选择来源' : '未开启角色数据源'}
                />
              </SelectTrigger>
              <SelectContent>
                {sync.characterProviders.map((provider) => (
                  <SelectItem key={provider.sourceId} value={provider.sourceId}>
                    {formatCharacterProviderName(provider)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sync-external-id">游戏 ID</Label>
            <Input
              id="sync-external-id"
              disabled={sync.isSyncing}
              value={sync.gameIdInput}
              onChange={(event) => sync.setGameIdInput(event.target.value)}
              placeholder={sync.activeProvider?.description || '请输入游戏 ID'}
            />
          </div>

          <CharacterSyncModeSelect
            value={sync.syncMode}
            disabled={sync.isSyncing}
            onChange={sync.setSyncMode}
          />

          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={sync.saveImagesToLocal}
              disabled={sync.isSyncing}
              onCheckedChange={(checked) => sync.setSaveImagesToLocal(checked === true)}
            />
            <span>将角色图片保存到本地</span>
          </label>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={sync.isSyncing} onClick={onClose}>
            取消
          </Button>
          <Button
            type="button"
            disabled={sync.isSyncing || !sync.activeSource}
            onClick={() => void sync.submitSync()}
          >
            {sync.isSyncing ? (
              <>
                <Loader2Icon className="animate-spin" />
                同步中...
              </>
            ) : (
              '同步'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
