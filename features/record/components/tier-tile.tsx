import Image from 'next/image'
import { memo, useState } from 'react'

import { getProxyImageUrl } from '@/lib/proxy-image'
import { cn } from '@/lib/utils'

import type { GameCardListItem } from '@/types/game'

export function TierFace({ game }: { game: GameCardListItem }) {
  const src = getProxyImageUrl(game.cover || '')
  const [failed, setFailed] = useState('')
  return (
    <>
      {src && (
        <Image
          alt=""
          src={src}
          fill
          sizes="128px"
          unoptimized={failed === src}
          draggable={false}
          className="pointer-events-none object-cover"
          onError={(e) => {
            if (failed === src) e.currentTarget.hidden = true
            else setFailed(src)
          }}
        />
      )}
      <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/95 via-black/65 to-transparent px-1 pt-5 pb-1 text-center text-white">
        <span className="line-clamp-2 wrap-anywhere">{game.title}</span>
      </span>
    </>
  )
}

type Props = {
  game: GameCardListItem
  pending: boolean
  dragging: boolean
  select: (id: string) => void
}
export default memo(function TierTile({ game, pending, dragging, select }: Props) {
  return (
    <button
      type="button"
      data-tier-game={game.id}
      title={pending ? undefined : game.title}
      aria-label={'评价 ' + game.title}
      draggable={false}
      onClick={() => select(game.id)}
      className={cn(
        'bg-muted focus-visible:ring-primary relative grid size-full cursor-grab place-items-center overflow-hidden rounded-md text-xs ring-inset select-none focus-visible:ring-2 active:cursor-grabbing',
        dragging && 'opacity-40',
      )}
    >
      <TierFace game={game} />
    </button>
  )
})
