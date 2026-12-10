import { LocateFixedIcon, MapPinIcon, MinusIcon, PlusIcon } from 'lucide-react'
import { useImperativeHandle, useState, type Ref } from 'react'

import { usePilgrimageMap } from '../../hooks/use-pilgrimage-map'
import { TILE_SIZE } from '../../lib/pilgrimage-map'
import {
  getPilgrimagePointName,
  type PilgrimageNamePreference,
} from '../../lib/pilgrimage-point-details'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

import type { GamePilgrimagePoint } from '@/types/game'

const TILE_BASE_URL = 'https://tile.openstreetmap.org'

export type PilgrimageMapHandle = { focusPoint: (id: string) => void }

export function GamePilgrimageMap({
  namePreference,
  points,
  ref,
}: {
  namePreference: PilgrimageNamePreference
  points: readonly GamePilgrimagePoint[]
  ref: Ref<PilgrimageMapHandle>
}) {
  const map = usePilgrimageMap(points)
  const [hasLoadedTiles, setHasLoadedTiles] = useState(false)
  const [hasTileError, setHasTileError] = useState(false)

  useImperativeHandle(ref, () => ({ focusPoint: (id) => map.focusPoint(id, true) }), [
    map.focusPoint,
  ])

  return (
    <Card ref={map.mapRef} variant="outline" className="relative gap-0 overflow-hidden py-0">
      <div
        ref={map.viewportRef}
        role="region"
        aria-label="巡礼地图，可用方向键移动、滚轮缩放"
        tabIndex={0}
        onPointerDown={map.startDrag}
        onPointerMove={map.moveDrag}
        onLostPointerCapture={map.finishDrag}
        onKeyDown={map.moveWithKeyboard}
        className="bg-muted focus-visible:ring-ring relative h-[clamp(18rem,52cqh,32rem)] cursor-grab touch-none overflow-hidden outline-none select-none focus-visible:ring-2 focus-visible:ring-inset active:cursor-grabbing"
      >
        {map.tiles.map((tile) => (
          <img
            key={tile.key}
            src={`${TILE_BASE_URL}/${tile.path}`}
            alt=""
            aria-hidden="true"
            width={TILE_SIZE}
            height={TILE_SIZE}
            decoding="async"
            draggable={false}
            referrerPolicy="strict-origin-when-cross-origin"
            className="pointer-events-none absolute max-w-none"
            style={{ left: tile.left, top: tile.top }}
            onLoad={() => setHasLoadedTiles(true)}
            onError={(event) => {
              event.currentTarget.style.visibility = 'hidden'
              setHasTileError(true)
            }}
          />
        ))}
        {hasTileError && !hasLoadedTiles ? (
          <div
            role="status"
            className="text-muted-foreground pointer-events-none absolute inset-0 grid place-items-center text-sm"
          >
            底图加载失败
          </div>
        ) : null}
        {map.markers.map(({ point, left, top }) => {
          const selected = map.selectedPoint?.id === point.id
          const name = getPilgrimagePointName(point, namePreference)
          return (
            <button
              key={point.id}
              type="button"
              title={name}
              aria-label={`定位到${name}`}
              aria-pressed={selected}
              onClick={() => map.focusPoint(point.id)}
              style={{ left, top }}
              className={cn(
                'focus-visible:ring-ring absolute grid size-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full shadow-sm outline-none focus-visible:z-10 focus-visible:ring-2',
                selected
                  ? 'bg-primary text-primary-foreground ring-background z-10 ring-2'
                  : 'bg-background text-primary hover:z-10',
              )}
            >
              <MapPinIcon className="size-4" aria-hidden="true" />
            </button>
          )
        })}
      </div>
      <div className="absolute top-2 right-2 z-20 flex flex-col gap-1.5">
        <Button
          type="button"
          size="icon-sm"
          variant="outline"
          aria-label="放大地图"
          disabled={!map.canZoomIn}
          onClick={() => map.zoomBy(1)}
        >
          <PlusIcon aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="icon-sm"
          variant="outline"
          aria-label="缩小地图"
          disabled={!map.canZoomOut}
          onClick={() => map.zoomBy(-1)}
        >
          <MinusIcon aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="icon-sm"
          variant="outline"
          aria-label="显示所有巡礼地点"
          onClick={map.resetView}
        >
          <LocateFixedIcon aria-hidden="true" />
        </Button>
      </div>
      <div className="pointer-events-none absolute inset-x-2 bottom-2 z-20 flex flex-wrap items-end justify-between gap-1.5">
        <div role="status" className="min-w-0">
          {map.selectedPoint ? (
            <p className="bg-background rounded-md px-2 py-1 text-sm break-words shadow-xs">
              {getPilgrimagePointName(map.selectedPoint, namePreference)}
            </p>
          ) : null}
        </div>
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="bg-background text-muted-foreground hover:text-foreground pointer-events-auto ml-auto rounded px-1.5 py-0.5 text-xs underline-offset-2 hover:underline"
        >
          © OpenStreetMap contributors
        </a>
      </div>
    </Card>
  )
}
