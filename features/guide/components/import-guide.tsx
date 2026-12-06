'use client'

import { ImportIcon, Loader2 } from 'lucide-react'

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
        <DialogTrigger asChild>
          <Button type="button" variant="outline">
            <ImportIcon className="h-4 w-4" />
            导入攻略
          </Button>
        </DialogTrigger>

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
              <Select value={selectedGameId} onValueChange={setSelectedGameId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="请选择要绑定的游戏" />
                </SelectTrigger>
                <SelectContent>
                  {gameCards.map((game) => (
                    <SelectItem key={game.id} value={game.id}>
                      {game.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
              {isImporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  导入中...
                </>
              ) : (
                '导入攻略'
              )}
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
