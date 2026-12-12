'use client'

import { CopyIcon, QrCodeIcon } from 'lucide-react'
import Image from 'next/image'
import { toast } from 'sonner'

import { copyTextWithFallback } from '../lib/copy-text'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import groupPoster from '@/images/qq-group.jpg'

export function QQGroupActions({ groupNumber }: { groupNumber: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
      <span className="select-all">{groupNumber}</span>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        aria-label="复制 QQ 群号"
        title="复制 QQ 群号"
        onClick={() =>
          void copyTextWithFallback(groupNumber).then(
            () => toast.success('已复制 QQ 群号'),
            () => toast.error('复制失败，请手动复制群号'),
          )
        }
      >
        <CopyIcon />
      </Button>
      <Dialog>
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="查看 QQ 群二维码"
            title="查看 QQ 群二维码"
          >
            <QrCodeIcon />
          </Button>
        </DialogTrigger>
        <DialogContent
          aria-describedby={undefined}
          className="max-h-[90dvh] overflow-y-auto p-4 sm:max-w-sm"
        >
          <DialogTitle className="pr-8">QQ 交流群</DialogTitle>
          <Image
            src={groupPoster}
            alt={`VNWeb QQ 交流群入群二维码（${groupNumber}）`}
            unoptimized
            className="mx-auto h-auto max-h-[min(72dvh,36rem)] w-auto max-w-full rounded-md bg-white object-contain p-2"
            onError={() => toast.error('二维码加载失败，请使用群号加群')}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
