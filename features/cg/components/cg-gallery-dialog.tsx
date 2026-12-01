'use client'

import { MaximizeIcon, XIcon } from 'lucide-react'
import { useRef } from 'react'

import { CgGalleryScene, GALLERY_BUTTON } from './cg-gallery-scene'
import { CgViewerDialog } from './cg-viewer-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { useCgGallery } from '@/features/cg/hooks/use-cg-gallery'

import type { CgRecord } from '@/types/cg'

type CgGalleryDialogProps = {
  items: CgRecord[]
  initialId: number
  isApplyingMedia: boolean
  onClose: () => void
  restoreFocus: () => void
  onSetAsBackground: (cg: CgRecord) => void
  onSetAsCover: (cg: CgRecord) => void
}

export function CgGalleryDialog({
  items,
  initialId,
  onClose,
  restoreFocus,
  ...mediaActions
}: CgGalleryDialogProps) {
  const gallery = useCgGallery(items, initialId)
  const dialogRef = useRef<HTMLDivElement>(null)
  const detailButtonRef = useRef<HTMLButtonElement>(null)

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        ref={dialogRef}
        showCloseButton={false}
        tabIndex={-1}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          dialogRef.current?.focus()
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          restoreFocus()
        }}
        onKeyDown={gallery.handleKeyDown}
        onWheel={gallery.handleWheel}
        className="top-0 left-0 block h-dvh max-w-none translate-x-0 translate-y-0 overflow-hidden overscroll-none rounded-none border-0 bg-[#0a0a0a] p-0 text-white shadow-none data-[state=closed]:animate-none data-[state=open]:animate-none sm:max-w-none"
      >
        <DialogTitle className="sr-only">CG 相册</DialogTitle>
        <DialogDescription className="sr-only">
          使用左右方向键切换图片，选择居中图片可查看原图。
        </DialogDescription>
        <div className="absolute inset-2 overflow-hidden rounded-[22px] border border-white/10 sm:inset-x-6 sm:inset-y-3">
          <CgGalleryScene
            gallery={gallery}
            actions={
              <>
                <Button
                  ref={detailButtonRef}
                  type="button"
                  variant="outline"
                  size="icon-lg"
                  className={GALLERY_BUTTON}
                  aria-label="查看原图"
                  onClick={gallery.openDetail}
                >
                  <MaximizeIcon />
                </Button>
                <DialogClose asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    className={GALLERY_BUTTON}
                    aria-label="关闭 CG 相册"
                  >
                    <XIcon />
                  </Button>
                </DialogClose>
              </>
            }
          />
        </div>
      </DialogContent>
      <CgViewerDialog
        {...mediaActions}
        cg={gallery.detail}
        currentIndex={gallery.currentIndex}
        totalCount={gallery.count}
        onClose={gallery.closeDetail}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          detailButtonRef.current?.focus()
        }}
        onPrev={() => gallery.step(-1)}
        onNext={() => gallery.step(1)}
      />
    </Dialog>
  )
}
