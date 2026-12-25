import { useLayoutEffect, useRef } from 'react'

import { type useGameTiers } from './use-game-tiers'
import { lift } from '@/lib/lift-card'

import type { PointerEvent as ReactPointerEvent } from 'react'

export function useTierDragMotion({
  dragged,
  drag,
  rate,
  preview,
  rows,
}: ReturnType<typeof useGameTiers>) {
  const board = useRef<HTMLElement>(null)
  const cancel = useRef<(() => void) | null>(null)
  const blockClick = useRef(false)
  const flight = useRef<{ id: string; finish: ReturnType<typeof lift>['finish'] } | null>(null)
  useLayoutEffect(() => {
    if (!dragged && flight.current) {
      const { id, finish } = flight.current
      flight.current = null
      finish(
        board.current?.querySelector<HTMLElement>('[data-tier-game="' + CSS.escape(id) + '"]') ??
          undefined,
      )
    }
  }, [dragged])
  useLayoutEffect(
    () => () => {
      cancel.current?.()
      flight.current?.finish()
    },
    [],
  )
  function start(event: ReactPointerEvent<HTMLElement>) {
    blockClick.current = false
    if (event.pointerType === 'touch' || event.button !== 0 || !event.isPrimary) return
    const source = (event.target as HTMLElement).closest<HTMLElement>('[data-tier-game]')
    const id = source?.dataset.tierGame
    if (!source || !id) return
    cancel.current?.()
    const controller = new AbortController()
    const options = { signal: controller.signal }
    let card: ReturnType<typeof lift> | undefined
    const origin = source.closest('[data-tier-drop]')?.getAttribute('data-tier-drop')
    const from = Number(source.closest<HTMLElement>('[data-index]')?.dataset.index)
    function locate(e: PointerEvent) {
      const target = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest<HTMLElement>('[data-tier-drop]')
      if (!target || !board.current?.contains(target)) return
      const row = rows.find((r) => r.name === target.dataset.tierDrop)
      if (!row) return { tier: undefined, anchor: undefined }
      const grid = target.querySelector<HTMLElement>('[data-columns]')
      let index = row.games.length
      if (grid) {
        const rect = grid.getBoundingClientRect()
        const columns = Number(grid.dataset.columns)
        const x = (e.clientX - rect.left) / Number(grid.dataset.stride)
        const y = Math.max(0, Math.floor((e.clientY - rect.top) / Number(grid.dataset.step)))
        const same = origin === row.name
        const column = Math.min(columns, Math.max(0, same ? Math.floor(x) : Math.round(x)))
        index = Math.min(index, y * columns + column)
        if (same && index > from) index++
      }
      return { tier: row.name, anchor: row.games[index]?.id }
    }
    function stop() {
      preview()
      controller.abort()
      cancel.current = null
      if (card) drag(undefined)
    }
    cancel.current = stop
    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerId !== event.pointerId) return
        if (!card) {
          if (Math.hypot(e.clientX - event.clientX, e.clientY - event.clientY) < 5) return
          card = lift(event, source, 'data-tier-game')
          flight.current = { id, finish: card.finish }
          blockClick.current = true
          drag(id)
        }
        card.move(e)
        const dest = locate(e)
        preview(dest?.tier, dest?.anchor)
      },
      options,
    )
    window.addEventListener(
      'pointerup',
      (e) => {
        if (e.pointerId !== event.pointerId) return
        if (card) {
          const dest = locate(e)
          if (dest) rate(id, dest.tier, { anchor: dest.anchor })
        }
        stop()
      },
      options,
    )
    window.addEventListener('blur', stop, options)
    window.addEventListener('pointercancel', stop, options)
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') stop()
      },
      options,
    )
  }
  function click(event: React.MouseEvent) {
    if (blockClick.current && event.detail) {
      event.preventDefault()
      event.stopPropagation()
    }
    blockClick.current = false
  }
  return { board, start, click }
}
