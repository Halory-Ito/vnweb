import { Grid3X3Icon } from 'lucide-react'
import { useMemo } from 'react'

import { useCollageExport, type Tile } from '../hooks/use-game-collage'
import { TileGrid } from './collage-grid'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'

import type { GameCardListItem } from '@/types'

export default function GameCollage({
  games,
  titles,
}: {
  games: GameCardListItem[]
  titles: Record<string, string>
}) {
  const selected = useMemo(
    () => games.map((game) => ({ ...game, caption: titles[game.id]?.trim() ?? '' })),
    [games, titles],
  )
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" className="h-9" disabled={selected.length !== 9}>
          <Grid3X3Icon />
          预览与导出
        </Button>
      </DialogTrigger>
      {selected.length === 9 && (
        <DialogContent aria-describedby={undefined} className="max-h-[90dvh] overflow-y-auto">
          <DialogTitle>游戏九宫格</DialogTitle>
          <Preview games={selected} />
        </DialogContent>
      )}
    </Dialog>
  )
}

const ratios = [
  '1:1',
  '4:3',
  '3:4',
  '3:2',
  '2:3',
  '4:5',
  '5:4',
  '16:9',
  '9:16',
  '16:10',
  '10:16',
  '21:9',
]

function Preview({ games }: { games: Tile[] }) {
  const {
    grid,
    ratio,
    setRatio,
    gap,
    setGap,
    font,
    setFont,
    width,
    height,
    tileWidth,
    tileHeight,
    busy,
    error,
    save,
  } = useCollageExport()
  return (
    <>
      <div className="grid grid-cols-2 items-end gap-4 text-sm sm:grid-cols-3">
        <div className="col-span-2 grid gap-1 sm:col-span-1">
          画布比例
          <Select value={ratio} onValueChange={setRatio}>
            <SelectTrigger aria-label="画布比例" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ratios.map((value) => (
                <SelectItem key={value} value={value}>
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          字号 {font} px
          <Slider
            className="h-9"
            thumbLabel="字号"
            min={12}
            max={72}
            value={[font]}
            onValueChange={([v]) => setFont(v)}
          />
        </div>
        <div>
          间距 {gap} px
          <Slider
            className="h-9"
            thumbLabel="间距"
            min={0}
            max={48}
            value={[gap]}
            onValueChange={([v]) => setGap(v)}
          />
        </div>
      </div>
      <div
        ref={grid}
        className="[container-type:inline-size] mx-auto w-full min-w-0"
        style={{ maxWidth: (55 * width) / height + 'dvh' }}
      >
        <TileGrid
          games={games}
          width={tileWidth}
          height={tileHeight}
          font={font}
          spacing={(gap / width) * 100 + 'cqw'}
          ratio={width + '/' + height}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span aria-live="polite">{error || '点选两格交换位置'}</span>
        <Button variant="outline" disabled={busy} onClick={save}>
          导出 PNG
        </Button>
      </div>
    </>
  )
}
