'use client'

import { CgImportDirectoryTab } from './cg-import-directory-tab'
import { CgImportSearchTab } from './cg-import-search-tab'
import { CgImportUploadTab } from './cg-import-upload-tab'
import { CgImportUrlTab } from './cg-import-url-tab'
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCgImport, type CgImportTab } from '@/features/cg/hooks/use-cg-import'
import { CG_CATEGORY_OPTIONS } from '@/features/cg/lib/cg-format'

type CgImportDialogProps = {
  open: boolean
  fixedGameId?: number | null
  initialGameId?: number | null
  defaultKeyword?: string
  onCompleted?: (gameId: number) => Promise<void> | void
  onClose: () => void
}

export function CgImportDialog({
  open,
  fixedGameId,
  initialGameId,
  defaultKeyword,
  onCompleted,
  onClose,
}: CgImportDialogProps) {
  const imp = useCgImport({
    open,
    fixedGameId,
    initialGameId,
    defaultKeyword,
    onCompleted,
    onClose,
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !imp.isBusy) imp.handleClose()
      }}
    >
      <DialogContent className="flex max-h-[88dvh] flex-col gap-3 overflow-hidden sm:max-w-3xl">
        <DialogHeader className="shrink-0">
          <DialogTitle>导入 CG</DialogTitle>
          <DialogDescription className="sr-only">
            通过本地上传、目录导入、在线搜图或图片链接为游戏添加 CG
          </DialogDescription>
        </DialogHeader>

        <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2">
          {!fixedGameId ? (
            <div className="space-y-1.5">
              <Label>目标游戏</Label>
              <Select
                value={imp.selectedGameId || undefined}
                disabled={imp.isBusy || imp.isLoadingGames}
                onValueChange={imp.setSelectedGameId}
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={
                      imp.isLoadingGames ? <Spinner aria-label="加载游戏列表中" /> : '选择游戏'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {imp.games.map((game) => (
                    <SelectItem key={game.id} value={game.id}>
                      {game.title || game.originalTitle}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label>默认分类</Label>
            <Select value={imp.category} disabled={imp.isBusy} onValueChange={imp.setCategory}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CG_CATEGORY_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Tabs
          value={imp.activeTab}
          onValueChange={(value) => {
            if (!imp.isBusy) imp.setActiveTab(value as CgImportTab)
          }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="shrink-0 scrollbar-none overflow-x-auto">
            <TabsList className="w-max sm:w-full">
              <TabsTrigger value="upload">本地上传</TabsTrigger>
              <TabsTrigger value="directory">目录导入</TabsTrigger>
              <TabsTrigger value="search">在线搜图</TabsTrigger>
              <TabsTrigger value="url">图片链接</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="upload" className="min-h-0 flex-1 overflow-y-auto pt-2">
            <CgImportUploadTab imp={imp} />
          </TabsContent>
          <TabsContent value="directory" className="min-h-0 flex-1 overflow-y-auto pt-2">
            <CgImportDirectoryTab imp={imp} />
          </TabsContent>
          <TabsContent value="search" className="flex min-h-0 flex-1 flex-col overflow-y-auto pt-2">
            <CgImportSearchTab imp={imp} />
          </TabsContent>
          <TabsContent value="url" className="min-h-0 flex-1 overflow-y-auto pt-2">
            <CgImportUrlTab imp={imp} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
