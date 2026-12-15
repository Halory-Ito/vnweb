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
import { BusyLabel } from '@/components/ui/loading'
import { Textarea } from '@/components/ui/textarea'

import type { useImportEditor } from '../../hooks/use-import-editor'

type EditorProps = Omit<ReturnType<typeof useImportEditor>, 'loadEditor'> & {
  editDialogOpen: boolean
  setEditDialogOpen: (open: boolean) => void
  isSaving: boolean
}

export function ManualImportEditor({
  editDialogOpen,
  setEditDialogOpen,
  editableGameInfo,
  handleConfirm,
  handleFormValueChange,
  isSaving,
}: EditorProps) {
  return (
    <Dialog open={editDialogOpen} onOpenChange={isSaving ? undefined : setEditDialogOpen}>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>编辑游戏信息</DialogTitle>
          <DialogDescription className="sr-only">识别成功后可在此修改部分字段</DialogDescription>
        </DialogHeader>

        {editableGameInfo !== null && (
          <form className="flex min-h-0 flex-1 flex-col overflow-hidden" onSubmit={handleConfirm}>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
              <div className="space-y-2">
                <div className="text-sm">游戏名称</div>
                <Input
                  aria-label="游戏名称"
                  value={editableGameInfo.name}
                  onChange={(e) => handleFormValueChange('name', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm">中文名称</div>
                <Input
                  aria-label="中文名称"
                  value={editableGameInfo.nameCn}
                  onChange={(e) => handleFormValueChange('nameCn', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm">发布日期</div>
                <Input
                  aria-label="发布日期"
                  value={editableGameInfo.date}
                  onChange={(e) => handleFormValueChange('date', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm">封面链接</div>
                <Input
                  aria-label="封面链接"
                  value={editableGameInfo.cover}
                  onChange={(e) => handleFormValueChange('cover', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm">标签（逗号分隔）</div>
                <Input
                  aria-label="标签（逗号分隔）"
                  value={editableGameInfo.tags}
                  onChange={(e) => handleFormValueChange('tags', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm">开发商</div>
                <Input
                  aria-label="开发商"
                  value={editableGameInfo.developer}
                  onChange={(e) => handleFormValueChange('developer', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm">发行商</div>
                <Input
                  aria-label="发行商"
                  value={editableGameInfo.publisher}
                  onChange={(e) => handleFormValueChange('publisher', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm">简介</div>
                <Textarea
                  aria-label="简介"
                  value={editableGameInfo.summary}
                  onChange={(e) => handleFormValueChange('summary', e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() => setEditDialogOpen(false)}
              >
                取消
              </Button>
              <Button type="submit" disabled={isSaving || !editableGameInfo.name.trim()}>
                <BusyLabel busy={isSaving}>确定</BusyLabel>
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
