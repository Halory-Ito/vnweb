import { useBackgroundImageDialog } from '../hooks/use-background-image-dialog'
import { BackgroundCgPicker } from './background-cg-picker'
import { BackgroundUploadPanel } from './background-upload-panel'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import type { BackgroundUploadTarget } from '@/lib/settings/background-settings'

export function BackgroundImageDialog({
  target,
  targetLabel,
  triggerLabel = '重新选择',
  triggerSize = 'default',
  onSave,
}: {
  target: BackgroundUploadTarget
  targetLabel: string
  triggerLabel?: string
  triggerSize?: 'default' | 'sm'
  onSave: (url: string) => Promise<void>
}) {
  const dialog = useBackgroundImageDialog(target, onSave)
  const close = () => dialog.changeOpen(false)

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.changeOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size={triggerSize}>
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="flex max-h-[calc(100dvh-2rem)] min-w-0 flex-col p-4 sm:max-w-3xl sm:p-6"
        showCloseButton={!dialog.isSaving}
      >
        <DialogHeader className="shrink-0 pr-8">
          <DialogTitle>为{targetLabel}选择背景图片</DialogTitle>
        </DialogHeader>
        <Tabs
          value={dialog.source}
          onValueChange={dialog.setSource}
          className="min-h-0 min-w-0 gap-4"
        >
          <TabsList aria-label="背景图片来源" className="w-full shrink-0 sm:w-fit">
            <TabsTrigger value="upload" disabled={dialog.isSaving}>
              本地上传
            </TabsTrigger>
            <TabsTrigger value="cg" disabled={dialog.isSaving}>
              从 CG 库选择
            </TabsTrigger>
          </TabsList>
          <TabsContent
            value="upload"
            forceMount
            className="flex min-h-0 flex-col data-[state=inactive]:hidden"
          >
            <BackgroundUploadPanel
              target={target}
              isSaving={dialog.isSaving}
              onCancel={close}
              onUpload={(file, name) => dialog.save({ file, name })}
            />
          </TabsContent>
          <TabsContent
            value="cg"
            forceMount
            className="flex min-h-0 flex-col gap-4 data-[state=inactive]:hidden"
          >
            <BackgroundCgPicker
              active={dialog.open && dialog.source === 'cg'}
              isSaving={dialog.isSaving}
              onCancel={close}
              onSave={(url) => dialog.save({ url })}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
