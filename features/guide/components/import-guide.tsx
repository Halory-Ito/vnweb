'use client'

import { ImportIcon } from 'lucide-react'

import { GameSelect } from '@/components/game-select'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { BusyLabel } from '@/components/ui/loading'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import ImportJsonTab from '@/features/guide/components/import-json-tab'
import OverwriteGuideAlert from '@/features/guide/components/overwrite-guide-alert'
import { useImportGuide } from '@/features/guide/hooks/use-import-guide'

export default function ImportGuide() {
  const {
    open,
    setOpen,
    selectedGameId,
    setSelectedGameId,
    gameCards,
    jsonText,
    jsonError,
    setJsonText,
    isImporting,
    canImport,
    handleImport,
    isOverwriteAlertOpen,
    setIsOverwriteAlertOpen,
    confirmOverwrite,
    selectedGameTitle,
  } = useImportGuide()

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <Tooltip>
          <TooltipTrigger asChild>
            <DialogTrigger asChild>
              <Button type="button" variant="outline" size="icon" aria-label="导入攻略">
                <ImportIcon aria-hidden="true" />
              </Button>
            </DialogTrigger>
          </TooltipTrigger>
          <TooltipContent>导入攻略</TooltipContent>
        </Tooltip>

        <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>导入攻略</DialogTitle>
            <DialogDescription className="sr-only">粘贴 JSON 数据导入攻略</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <ImportJsonTab
              jsonText={jsonText}
              jsonError={jsonError}
              onJsonTextChange={setJsonText}
            />

            {/* 绑定游戏 */}
            <div className="space-y-2">
              <div className="text-sm font-medium">绑定游戏</div>
              <GameSelect
                games={gameCards}
                value={selectedGameId}
                onChange={setSelectedGameId}
                placeholder="请选择要绑定的游戏"
              />
            </div>
          </div>

          <DialogFooter className="flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isImporting}
              className="w-full sm:w-auto"
            >
              取消
            </Button>
            <Button
              type="button"
              onClick={handleImport}
              disabled={!canImport || isImporting}
              className="w-full sm:w-auto"
            >
              <BusyLabel busy={isImporting}>导入攻略</BusyLabel>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <OverwriteGuideAlert
        open={isOverwriteAlertOpen}
        onOpenChange={setIsOverwriteAlertOpen}
        gameTitle={selectedGameTitle}
        onConfirm={confirmOverwrite}
        isLoading={isImporting}
      />
    </>
  )
}
