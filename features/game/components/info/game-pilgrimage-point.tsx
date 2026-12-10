import { ImageOffIcon, MapPinIcon } from 'lucide-react'
import Image from 'next/image'
import { memo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

import type { GamePilgrimagePoint as Point } from '@/types/game'

export const GamePilgrimagePoint = memo(function GamePilgrimagePoint({
  point,
  displayName,
  onOpenDetails,
  onShowOnMap,
}: {
  point: Point
  displayName: string
  onOpenDetails: (id: string, trigger: HTMLButtonElement) => void
  onShowOnMap?: (id: string) => void
}) {
  const [failedImage, setFailedImage] = useState<string>()
  const image = point.image !== failedImage ? point.image : undefined
  return (
    <Card variant="outline" className="h-full gap-0 overflow-hidden py-0">
      {point.image ? (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={`查看${displayName}的巡礼详情`}
          onClick={(event) => onOpenDetails(point.id, event.currentTarget)}
          className="bg-muted focus-visible:outline-ring relative grid aspect-video w-full cursor-pointer place-items-center overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          {image ? (
            <Image
              src={image}
              alt={`${displayName}的场景截图`}
              fill
              unoptimized
              loading="lazy"
              referrerPolicy="no-referrer"
              className="object-contain"
              onError={() => setFailedImage(image)}
            />
          ) : (
            <ImageOffIcon aria-hidden="true" className="text-muted-foreground size-6" />
          )}
        </button>
      ) : null}
      <div className="flex min-w-0 flex-1 items-start justify-between gap-2 p-3">
        <div className="min-w-0 space-y-1">
          <h3 className="text-sm font-medium wrap-anywhere">{displayName}</h3>
          {onShowOnMap && point.origin ? (
            <p className="text-muted-foreground text-xs wrap-anywhere">{point.origin}</p>
          ) : null}
        </div>
        {onShowOnMap && point.coordinates ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="shrink-0"
            aria-label={`在地图上查看${displayName}`}
            onClick={() => onShowOnMap(point.id)}
          >
            <MapPinIcon aria-hidden="true" /> 地图
          </Button>
        ) : null}
      </div>
    </Card>
  )
})
