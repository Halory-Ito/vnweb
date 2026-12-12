'use client'

import { useManualImport } from '../../hooks/use-manual-import'
import { ManualImportEditor } from './manual-import-editor'
import { ManualImportResults } from './manual-import-results'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { BusyLabel } from '@/components/ui/loading'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import type { GameImportDialogProps } from './types'

export const ManualImportDialog = ({
  children,
  initialProvider,
  lockProvider = false,
  dialogTitle = '添加游戏',
  dialogDescription,
}: GameImportDialogProps) => {
  const state = useManualImport({ initialProvider, lockProvider })
  const {
    searchDialogOpen,
    setSearchDialogOpen,
    providerOptions,
    activeProvider,
    setProvider,
    gameName,
    setGameName,
    gameId,
    setGameId,
    isSearching,
    isIdentifying,
    handleSearchByName,
    handleSearchById,
  } = state
  const busy = isSearching || isIdentifying
  return (
    <>
      <Dialog open={searchDialogOpen} onOpenChange={setSearchDialogOpen}>
        <DialogTrigger asChild>{children}</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialogTitle}</DialogTitle>
            {dialogDescription ? <DialogDescription>{dialogDescription}</DialogDescription> : null}
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <div className="min-w-16">数据来源</div>
              {lockProvider ? (
                <div className="text-sm font-medium">
                  {providerOptions.find((option) => option.value === activeProvider)?.label ??
                    activeProvider}
                </div>
              ) : (
                <Select
                  value={activeProvider || undefined}
                  onValueChange={setProvider}
                  disabled={busy || providerOptions.length === 0}
                >
                  <SelectTrigger className="min-w-32">
                    <SelectValue placeholder="未开启可用数据源" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {providerOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="flex items-center space-x-4">
              <div className="min-w-16">游戏名称</div>
              <Input type="text" value={gameName} onChange={(e) => setGameName(e.target.value)} />
              <Button
                type="button"
                variant="outline"
                disabled={busy || gameName.trim().length === 0 || !activeProvider}
                onClick={handleSearchByName}
              >
                <BusyLabel busy={isSearching}>搜索</BusyLabel>
              </Button>
            </div>
            <div className="flex items-center space-x-4">
              <div className="min-w-16">游戏 ID</div>
              <Input type="text" value={gameId} onChange={(e) => setGameId(e.target.value)} />
              <Button
                type="button"
                variant="outline"
                disabled={busy || gameId.trim().length === 0 || !activeProvider}
                onClick={handleSearchById}
              >
                <BusyLabel busy={isIdentifying}>识别</BusyLabel>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ManualImportResults {...state} />
      <ManualImportEditor {...state} />
    </>
  )
}
