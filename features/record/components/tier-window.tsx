import { memo, type RefObject } from 'react'
import { createPortal } from 'react-dom'

import { useTierPreview } from '../hooks/use-tier-preview'
import { useTierShift } from '../hooks/use-tier-shift'
import { useTierWindow } from '../hooks/use-tier-window'
import TierTile, { TierFace } from './tier-tile'

import type { GameCardListItem } from '@/types/game'

type Props = {
  games: GameCardListItem[]
  pending?: boolean
  dragged?: string
  select: (id: string) => void
}
function Preview({
  host,
  games,
  disabled,
}: {
  host: RefObject<HTMLDivElement | null>
  games: GameCardListItem[]
  disabled: boolean
}) {
  const preview = useTierPreview(host, games, disabled)
  return preview
    ? createPortal(
        <span
          aria-hidden="true"
          key={preview.game.id}
          style={preview.position}
          className="bg-muted motion-safe:animate-in motion-safe:zoom-in-90 motion-safe:slide-in-from-bottom-3 pointer-events-none fixed z-50 aspect-[3/4] overflow-hidden rounded-md text-sm shadow-2xl shadow-black/60 motion-safe:duration-150 motion-safe:ease-out"
        >
          <TierFace game={preview.game} />
        </span>,
        document.body,
      )
    : null
}
export default memo(function TierWindow({ games, pending = false, dragged, select }: Props) {
  const { ref, layout: l } = useTierWindow(games.length, pending)
  useTierShift(ref, pending, dragged)
  const extent =
    l && games.length
      ? (Math.ceil(games.length / l.columns) - 1) * l.step + (l.horizontal ? l.width : l.height)
      : 0
  return (
    <div
      ref={ref}
      className={
        pending
          ? 'h-[calc(16rem/3+0.5rem)] min-h-0 shrink-0 [scrollbar-width:none] gap-2 overflow-x-auto overflow-y-hidden overscroll-contain p-1 @2xl:h-auto @2xl:flex-1 @2xl:[scrollbar-width:thin] @2xl:overflow-x-hidden @2xl:overflow-y-auto @2xl:[--tier-axis:vertical]'
          : 'size-full gap-1.5 overflow-x-hidden overflow-y-auto overscroll-contain'
      }
    >
      {l && (
        <div
          className="relative"
          data-columns={l.columns}
          data-step={l.step}
          data-stride={l.width + l.gap}
          style={l.horizontal ? { width: extent, height: l.height } : { height: extent }}
        >
          {games.slice(l.first, l.end).map((game, i) => {
            const index = i + l.first
            return (
              <div
                key={game.id}
                data-index={index}
                className="absolute"
                style={{
                  width: l.width,
                  height: l.height,
                  left: l.horizontal ? index * l.step : (index % l.columns) * (l.width + l.gap),
                  top: l.horizontal ? 0 : Math.floor(index / l.columns) * l.step,
                }}
              >
                <TierTile
                  game={game}
                  pending={pending}
                  dragging={dragged === game.id}
                  select={select}
                />
              </div>
            )
          })}
        </div>
      )}
      {pending && <Preview host={ref} games={games} disabled={!!dragged} />}
    </div>
  )
})
