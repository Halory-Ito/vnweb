import { useCallback, useRef, useState } from 'react'

import { getPilgrimagePointName } from '../../lib/pilgrimage-point-details'
import { GamePilgrimagePoint } from './game-pilgrimage-point'
import { GamePilgrimagePointDialog } from './game-pilgrimage-point-dialog'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { enterCards } from '@/lib/content-entrance'

import type { useGamePilgrimage } from '../../hooks/use-game-pilgrimage'

const GRID_CLASS = 'grid gap-3 @lg:grid-cols-2 @3xl:grid-cols-3'

export function GamePilgrimageResults({
  pilgrimage,
  onShowOnMap,
}: {
  pilgrimage: ReturnType<typeof useGamePilgrimage>
  onShowOnMap?: (id: string) => void
}) {
  const [viewingPointId, setViewingPointId] = useState<string>()
  const afterClose = useRef<(() => void) | null>(null)
  const viewingPoint = pilgrimage.listPoints.find(({ id }) => id === viewingPointId)

  const openDetails = useCallback((id: string, trigger: HTMLButtonElement) => {
    afterClose.current = () => trigger.focus({ preventScroll: true })
    setViewingPointId(id)
  }, [])

  if (pilgrimage.isPending) {
    return (
      <div className={GRID_CLASS} aria-label="正在加载巡礼数据" aria-busy="true">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="aspect-video w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (pilgrimage.isError && !pilgrimage.count) {
    return (
      <Empty showArtwork={false}>
        <EmptyTitle role="alert">巡礼数据加载失败</EmptyTitle>
        <EmptyContent>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pilgrimage.isFetching}
            onClick={pilgrimage.retry}
          >
            重试
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  if (!pilgrimage.count) {
    return (
      <Empty showArtwork={false}>
        <EmptyTitle>
          {pilgrimage.showMap ? 'Anitabi 暂未收录这个条目的巡礼地点' : '暂无场景图片'}
        </EmptyTitle>
      </Empty>
    )
  }

  return (
    <>
      <ul ref={enterCards} className={GRID_CLASS}>
        {pilgrimage.listPoints.map((point) => (
          <li key={point.id} className="min-w-0">
            <GamePilgrimagePoint
              point={point}
              displayName={getPilgrimagePointName(point, pilgrimage.namePreference)}
              onOpenDetails={openDetails}
              onShowOnMap={onShowOnMap}
            />
          </li>
        ))}
      </ul>
      {viewingPoint ? (
        <GamePilgrimagePointDialog
          key={viewingPoint.id}
          point={viewingPoint}
          displayName={getPilgrimagePointName(viewingPoint, pilgrimage.namePreference)}
          onClose={() => setViewingPointId(undefined)}
          onAfterClose={() => {
            const action = afterClose.current
            afterClose.current = null
            action?.()
          }}
          onLocate={
            onShowOnMap && viewingPoint.coordinates
              ? () => {
                  afterClose.current = () => onShowOnMap(viewingPoint.id)
                  setViewingPointId(undefined)
                }
              : undefined
          }
        />
      ) : null}
    </>
  )
}
