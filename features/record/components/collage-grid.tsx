import { memo } from 'react'

import { useGameCollage, useTileCanvas, type Tile } from '../hooks/use-game-collage'

type Size = { width: number; height: number; font: number }

export function TileGrid({
  games,
  width,
  height,
  font,
  spacing,
  ratio,
}: Size & { games: Tile[]; spacing: string; ratio: string }) {
  const { order, active, swap } = useGameCollage(games)
  return (
    <div
      className="grid grid-cols-3 grid-rows-3 bg-[#faf8f4]"
      style={{ aspectRatio: ratio, gap: spacing, padding: spacing }}
    >
      {order.map((id, index) => (
        <Cover
          key={games[id].id}
          game={games[id]}
          index={index}
          active={active === index}
          width={width}
          height={height}
          font={font}
          swap={swap}
        />
      ))}
    </div>
  )
}

const Cover = memo(function Cover({
  game,
  index,
  active,
  width,
  height,
  font,
  swap,
}: Size & { game: Tile; index: number; active: boolean; swap: (index: number) => void }) {
  const ref = useTileCanvas(game, width, height, font)
  return (
    <button
      type="button"
      title={game.title}
      aria-label={'第' + (index + 1) + '格 ' + game.title}
      aria-pressed={active}
      onClick={() => swap(index)}
      className="after:ring-primary relative min-h-0 min-w-0 cursor-pointer overflow-hidden after:absolute after:inset-0 after:ring-inset hover:after:ring-2 aria-pressed:after:ring-4"
    >
      <canvas ref={ref} width={width} height={height} className="absolute inset-0 size-full" />
    </button>
  )
})
