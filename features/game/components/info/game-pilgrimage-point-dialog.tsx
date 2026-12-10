import { MapPinIcon } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'

import { formatPilgrimageTimestamp } from '../../lib/pilgrimage-point-details'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import type { GamePilgrimagePoint } from '@/types/game'

export function GamePilgrimagePointDialog({
  point,
  displayName,
  onClose,
  onAfterClose,
  onLocate,
}: {
  point: GamePilgrimagePoint
  displayName: string
  onClose: () => void
  onAfterClose: () => void
  onLocate?: () => void
}) {
  const [failedImage, setFailedImage] = useState<string>()
  const image = point.image !== failedImage ? point.image : undefined
  const fields = [
    { label: '原文', value: point.originalName },
    {
      label: '译名',
      value: point.translatedName === point.originalName ? undefined : point.translatedName,
    },
    { label: '坐标（纬度，经度）', value: point.coordinates?.join(', ') },
    { label: '集数', value: point.episode },
    {
      label: '截图时间',
      value:
        point.timestampSeconds === undefined
          ? undefined
          : formatPilgrimageTimestamp(point.timestampSeconds),
    },
    { label: '图片署名', value: point.origin },
    { label: '来源地址', value: point.originUrl },
  ].filter(({ value }) => value !== undefined)

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-h-[88dvh] overflow-y-auto p-4 sm:max-w-3xl sm:p-6"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          onAfterClose()
        }}
      >
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="leading-snug wrap-anywhere">{displayName}</DialogTitle>
          <DialogDescription className="sr-only">巡礼地点详情</DialogDescription>
        </DialogHeader>
        <div className="bg-muted relative grid aspect-video max-h-[48dvh] place-items-center overflow-hidden rounded-lg">
          {image ? (
            <Image
              src={image}
              alt={`${displayName}的场景截图`}
              fill
              unoptimized
              referrerPolicy="no-referrer"
              className="object-contain"
              onError={() => setFailedImage(image)}
            />
          ) : (
            <p className="text-muted-foreground text-sm" role="status">
              场景图片加载失败
            </p>
          )}
        </div>
        {fields.length > 0 ? (
          <dl className="grid gap-3 sm:grid-cols-2">
            {fields.map(({ label, value }) => (
              <div key={label} className="min-w-0 space-y-1">
                <dt className="text-muted-foreground text-xs">{label}</dt>
                <dd className="text-sm wrap-anywhere select-text">{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {onLocate ? (
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={onLocate}>
              <MapPinIcon aria-hidden="true" /> 在地图中定位
            </Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
