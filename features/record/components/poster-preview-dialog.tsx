'use client'

import { DownloadIcon } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { BusyLabel } from '@/components/ui/loading'
import { Skeleton } from '@/components/ui/skeleton'

interface PosterPreviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isLoading: boolean
  isExporting: boolean
  onGenerate: () => void
  children: ReactNode
}

export function PosterPreviewDialog({
  open,
  onOpenChange,
  isLoading,
  isExporting,
  onGenerate,
  children,
}: PosterPreviewDialogProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const posterRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<{ scale: number; width: number; height: number } | null>(null)

  useLayoutEffect(() => {
    if (!open || isLoading) return
    const viewport = viewportRef.current
    const poster = posterRef.current
    if (!viewport || !poster) return

    const updateFit = () => {
      const availW = viewport.clientWidth - 16
      const availH = viewport.clientHeight - 16
      const naturalW = poster.offsetWidth
      const naturalH = poster.offsetHeight
      if (!availW || !availH || !naturalW || !naturalH) return

      const scale = Math.min(1, availW / naturalW, availH / naturalH)
      setFit({
        scale,
        width: Math.round(naturalW * scale),
        height: Math.round(naturalH * scale),
      })
    }

    updateFit()
    const observer = new ResizeObserver(updateFit)
    observer.observe(viewport)
    observer.observe(poster)
    return () => observer.disconnect()
  }, [open, isLoading, children])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[90vh] max-h-[90vh] flex-col gap-4 sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>海报预览</DialogTitle>
        </DialogHeader>

        <div
          ref={viewportRef}
          className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-2"
        >
          {isLoading ? (
            <Skeleton
              role="status"
              aria-label="加载预览中"
              className="aspect-3/4 h-full max-h-[560px]"
            />
          ) : (
            <div
              className="relative shrink-0"
              style={fit ? { width: fit.width, height: fit.height } : undefined}
            >
              <div
                ref={posterRef}
                className="w-fit"
                style={
                  fit && fit.scale < 1
                    ? {
                        transform: `scale(${fit.scale})`,
                        transformOrigin: 'top left',
                      }
                    : undefined
                }
              >
                {children}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            关闭
          </Button>
          <Button onClick={onGenerate} disabled={isExporting || isLoading}>
            <DownloadIcon className="size-4" />
            <BusyLabel busy={isExporting}>生成海报</BusyLabel>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
