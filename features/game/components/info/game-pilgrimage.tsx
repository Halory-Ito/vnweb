'use client'

import { useId, useRef, useState } from 'react'

import { useGamePilgrimage } from '../../hooks/use-game-pilgrimage'
import { PILGRIMAGE_NAME_OPTIONS } from '../../lib/pilgrimage-point-details'
import { GameAnitabiMap } from './game-anitabi-map'
import { GamePilgrimageMap, type PilgrimageMapHandle } from './game-pilgrimage-map'
import { GamePilgrimageResults } from './game-pilgrimage-results'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'

import type { GamePilgrimagePoint } from '@/types/game'

export default function GamePilgrimage({
  gameId,
  externalSourceIds,
}: {
  gameId: number
  externalSourceIds: string
}) {
  const pilgrimage = useGamePilgrimage(gameId, externalSourceIds)
  const [showOfficialMap, setShowOfficialMap] = useState(true)
  const mapRef = useRef<PilgrimageMapHandle>(null)
  const mapToggleId = useId()

  if (pilgrimage.bangumiId === null) {
    return (
      <Empty data-tab-empty className="min-h-48" showArtwork={false}>
        <EmptyHeader>
          <EmptyTitle>尚未关联 Bangumi 条目</EmptyTitle>
          <EmptyDescription>可在游戏设置的「外部数据源 ID」中添加。</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <section aria-label="圣地巡礼" className="@container space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold" aria-live="polite">
          {pilgrimage.showMap ? '巡礼地点' : '巡礼图片'}
          {pilgrimage.count > 0 ? `（${pilgrimage.count}）` : ''}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {pilgrimage.bangumiIds.length > 1 ? (
            <Select value={String(pilgrimage.bangumiId)} onValueChange={pilgrimage.selectBangumiId}>
              <SelectTrigger size="sm" aria-label="选择 Bangumi 条目">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pilgrimage.bangumiIds.map((id) => (
                  <SelectItem key={id} value={String(id)}>
                    Bangumi #{id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          <Select value={pilgrimage.namePreference} onValueChange={pilgrimage.selectNamePreference}>
            <SelectTrigger size="sm" aria-label="地点名称显示方式">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PILGRIMAGE_NAME_OPTIONS.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {pilgrimage.showMap ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowOfficialMap((current) => !current)}
            >
              {showOfficialMap ? '使用内置地图' : '使用 Anitabi 原版地图'}
            </Button>
          ) : null}
          <div className="flex items-center gap-2">
            <Label htmlFor={mapToggleId}>显示地图</Label>
            <Switch
              id={mapToggleId}
              checked={pilgrimage.showMap}
              onCheckedChange={pilgrimage.setShowMap}
            />
          </div>
          {pilgrimage.count > 0 ? <PilgrimageCredits points={pilgrimage.listPoints} /> : null}
        </div>
      </div>
      {pilgrimage.showMap &&
        (showOfficialMap ? (
          <GameAnitabiMap
            key={`anitabi-map-${pilgrimage.bangumiId}`}
            bangumiId={pilgrimage.bangumiId}
            points={pilgrimage.points}
            ref={mapRef}
          />
        ) : pilgrimage.points.some(({ coordinates }) => coordinates) ? (
          <GamePilgrimageMap
            key={`builtin-map-${pilgrimage.bangumiId}`}
            namePreference={pilgrimage.namePreference}
            points={pilgrimage.points}
            ref={mapRef}
          />
        ) : null)}
      <GamePilgrimageResults
        key={`results-${pilgrimage.bangumiId}`}
        pilgrimage={pilgrimage}
        onShowOnMap={pilgrimage.showMap ? (id) => mapRef.current?.focusPoint(id) : undefined}
      />
    </section>
  )
}

function PilgrimageCredits({ points }: { points: readonly GamePilgrimagePoint[] }) {
  const origins = [
    ...new Set(points.flatMap(({ image, origin }) => (image && origin ? [origin] : []))),
  ]

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          图片来源
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="图片来源"
        className="text-muted-foreground max-h-(--radix-popover-content-available-height) max-w-(--radix-popover-content-available-width) space-y-2 overflow-y-auto text-sm wrap-anywhere"
      >
        {origins.length > 0 ? <p>{origins.join('、')}</p> : null}
        <a
          className="hover:text-foreground underline underline-offset-2"
          href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
          target="_blank"
          rel="noreferrer"
        >
          Anitabi 巡礼数据 · CC BY-NC-SA 4.0
        </a>
      </PopoverContent>
    </Popover>
  )
}
