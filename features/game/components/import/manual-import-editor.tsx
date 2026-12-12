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

import type { ManualImportState } from '../../hooks/use-manual-import'
export function ManualImportEditor({
  editDialogOpen,
  setEditDialogOpen,
  editableGameInfo,
  handleConfirm,
  handleFormValueChange,
  isSaving,
}: ManualImportState) {
  return (
    <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>编辑游戏信息</DialogTitle>
          <DialogDescription>识别成功后可在此修改部分字段</DialogDescription>
        </DialogHeader>

        {editableGameInfo !== null && (
          <form className="flex min-h-0 flex-1 flex-col overflow-hidden" onSubmit={handleConfirm}>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
              <div className="space-y-2">
                <div className="text-sm">游戏名称</div>
                <Input
                  value={editableGameInfo.name}
                  onChange={(e) => handleFormValueChange('name', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm">中文名称</div>
                <Input
                  value={editableGameInfo.nameCn}
                  onChange={(e) => handleFormValueChange('nameCn', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm">发布日期</div>
                <Input
                  value={editableGameInfo.date}
                  onChange={(e) => handleFormValueChange('date', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm">封面链接</div>
                <Input
                  value={editableGameInfo.cover}
                  onChange={(e) => handleFormValueChange('cover', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm">标签（逗号分隔）</div>
                <Input
                  value={editableGameInfo.tags}
                  onChange={(e) => handleFormValueChange('tags', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm">开发商</div>
                <Input
                  value={editableGameInfo.developer}
                  onChange={(e) => handleFormValueChange('developer', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm">发行商</div>
                <Input
                  value={editableGameInfo.publisher}
                  onChange={(e) => handleFormValueChange('publisher', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm">简介</div>
                <Textarea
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
              <Button type="submit" disabled={isSaving}>
                <BusyLabel busy={isSaving}>确定</BusyLabel>
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
