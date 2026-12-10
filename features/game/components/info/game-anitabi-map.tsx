import { useImperativeHandle, useRef, useState, type Ref } from 'react'

import { Card } from '@/components/ui/card'

import type { PilgrimageMapHandle } from './game-pilgrimage-map'
import type { GamePilgrimagePoint } from '@/types/game'

export function GameAnitabiMap({
  bangumiId,
  points,
  ref,
}: {
  bangumiId: number
  points: readonly GamePilgrimagePoint[]
  ref: Ref<PilgrimageMapHandle>
}) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [{ point, revision }, setView] = useState<{
    point?: GamePilgrimagePoint
    revision: number
  }>({
    revision: 0,
  })
  const url = new URL('https://www.anitabi.cn/map')
  url.searchParams.set('bangumiId', String(bangumiId))
  if (point?.coordinates) {
    const [latitude, longitude] = point.coordinates
    url.searchParams.set('pid', point.id)
    url.searchParams.set('c', `${longitude},${latitude}`)
    url.searchParams.set('z', '17')
  }

  useImperativeHandle(
    ref,
    () => ({
      focusPoint(id) {
        const selected = points.find((item) => item.id === id && item.coordinates)
        if (!selected) return
        setView((view) => ({ point: selected, revision: view.revision + 1 }))
        mapRef.current?.scrollIntoView({ block: 'nearest' })
        mapRef.current?.focus({ preventScroll: true })
      },
    }),
    [points],
  )

  return (
    <Card
      ref={mapRef}
      variant="outline"
      aria-label="Anitabi 原版地图"
      tabIndex={-1}
      className="overflow-hidden py-0"
    >
      <iframe
        key={revision}
        src={url.href}
        title="Anitabi 原版巡礼地图"
        loading="lazy"
        sandbox="allow-scripts allow-same-origin allow-forms"
        referrerPolicy="strict-origin"
        className="bg-muted block h-[clamp(22rem,65cqh,42rem)] w-full border-0"
      />
    </Card>
  )
}
