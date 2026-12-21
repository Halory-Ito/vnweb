import { useCallback, useRef, useState } from 'react'

import { getPilgrimagePointName } from '../../lib/pilgrimage-point-details'
import { GamePilgrimagePoint } from './game-pilgrimage-point'
import { GamePilgrimagePointDialog } from './game-pilgrimage-point-dialog'
import { PilgrimageSkeleton, GRID_CLASS } from './game-tab-skeletons'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyTitle } from '@/components/ui/empty'
import { enterCards } from '@/lib/content-entrance'

import type { useGamePilgrimage } from '../../hooks/use-game-pilgrimage'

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

  if (pilgrimage.isPending) return <PilgrimageSkeleton />

  if (pilgrimage.isError && !pilgrimage.count) {
    return (
      <Empty data-tab-empty className="min-h-48" showArtwork={false}>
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
      <Empty data-tab-empty className="min-h-48" showArtwork={false}>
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
