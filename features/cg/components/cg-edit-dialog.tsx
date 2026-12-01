'use client'

import { ImageIcon, Loader2Icon } from 'lucide-react'
import { useState } from 'react'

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
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useCgEdit } from '@/features/cg/hooks/use-cg-edit'
import { CG_CATEGORY_OPTIONS, getCgDisplayName } from '@/features/cg/lib/cg-format'
import { buildGameImagePreviewUrl } from '@/lib/game-image-preview'

import type { CgRecord } from '@/types/cg'

type CgEditDialogProps = {
  cg: CgRecord | null
  onClose: () => void
  onSuccess?: () => Promise<void> | void
}

function CgEditDialogBody({
  cg,
  onClose,
  onSuccess,
}: {
  cg: CgRecord
  onClose: () => void
  onSuccess?: () => Promise<void> | void
}) {
  const { form, isSubmitting, updateField, submit } = useCgEdit({ cg, onSuccess, onClose })
  const [previewFailedUrl, setPreviewFailedUrl] = useState('')
  const previewSrc = buildGameImagePreviewUrl(form.url.trim())
  const showPreview = Boolean(previewSrc) && previewFailedUrl !== previewSrc

  return (
    <Dialog open onOpenChange={(next) => !next && !isSubmitting && onClose()}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>编辑 CG 信息</DialogTitle>
          <DialogDescription className="sr-only">
            修改 {getCgDisplayName(cg)} 的名称、分类、来源与图片地址
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          <div className="bg-muted/25 flex aspect-video items-center justify-center overflow-hidden rounded-lg border">
            {showPreview ? (
              <img
                src={previewSrc}
                alt={form.name || getCgDisplayName(cg)}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
                onError={() => setPreviewFailedUrl(previewSrc)}
              />
            ) : (
              <ImageIcon className="text-muted-foreground size-9 opacity-45" />
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cg-edit-name">名称</Label>
              <Input
                id="cg-edit-name"
                disabled={isSubmitting}
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="例如：初遇海滨"
              />
            </div>
            <div className="space-y-1.5">
              <Label>分类</Label>
              <Select
                value={form.category || 'cg'}
                disabled={isSubmitting}
                onValueChange={(value) => updateField('category', value)}
              >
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
            <div className="space-y-1.5">
              <Label htmlFor="cg-edit-source">来源</Label>
              <Input
                id="cg-edit-source"
                disabled={isSubmitting}
                value={form.source}
                onChange={(e) => updateField('source', e.target.value)}
                placeholder="例如：游戏内 / 官网 / VNDB"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cg-edit-sort">排序值</Label>
              <Input
                id="cg-edit-sort"
                type="number"
                disabled={isSubmitting}
                value={form.sortOrder}
                onChange={(e) => updateField('sortOrder', e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cg-edit-url">
              图片地址 <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cg-edit-url"
              disabled={isSubmitting}
              value={form.url}
              onChange={(e) => updateField('url', e.target.value)}
              placeholder="https://... 或 /assets/cg/..."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cg-edit-desc">描述</Label>
            <Textarea
              id="cg-edit-desc"
              rows={3}
              disabled={isSubmitting}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="补充 CG 剧情场景或备注..."
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={onClose}>
              取消
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2Icon className="animate-spin" />
                  保存中...
                </>
              ) : (
                '保存'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function CgEditDialog({ cg, onClose, onSuccess }: CgEditDialogProps) {
  if (!cg) return null
  return <CgEditDialogBody key={cg.id} cg={cg} onClose={onClose} onSuccess={onSuccess} />
}
