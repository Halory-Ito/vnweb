import { useState, useEffect, useRef, type PointerEvent, type MouseEvent } from 'react'

import { moveItem, waitForDrag } from '@/lib/drag-sort'
import { lift } from '@/lib/lift-card'

import type { LaunchToolId } from '@/types/launch-tools'

export function useLaunchToolDrag(
  order: LaunchToolId[],
  save: (ids: LaunchToolId[]) => void,
  disabled: boolean,
) {
  const [preview, setPreview] = useState<{ ids: LaunchToolId[]; active: string } | null>(null)
  const cancel = useRef<(() => void) | null>(null)
  const suppressClick = useRef(false)
  useEffect(() => () => cancel.current?.(), [])

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || cancel.current) return
    suppressClick.current = false
    const grid = event.currentTarget
    const target = event.target as HTMLElement
    const card = target.closest<HTMLElement>('[data-tool]')
    if (
      disabled ||
      !card ||
      card.parentElement?.parentElement !== grid ||
      target.closest('button, [role="switch"]')
    )
      return

    const { pointerId } = event
    const controller = new AbortController()
    const options = { signal: controller.signal }
    let slots: DOMRect[] = []
    let floating: ReturnType<typeof lift> | undefined
    const from = order.findIndex((id) => id === card.dataset.tool)
    if (from < 0) return
    let to = from
    let inside = true
    const stopWaiting = waitForDrag(
      event,
      () => {
        if (!card.isConnected) return cleanup()
        slots = Array.from(grid.children, (node) => node.getBoundingClientRect())
        grid.setPointerCapture(pointerId)
        floating = lift(event, card, 'data-tool', true)
        floating.ghost.dataset.floating = ''
        setPreview({ ids: order, active: order[from]! })
        suppressClick.current = true
      },
      cleanup,
    )

    function cleanup() {
      stopWaiting()
      controller.abort()
      cancel.current = null
      if (grid.hasPointerCapture(pointerId)) grid.releasePointerCapture(pointerId)
      if (floating) {
        floating.finish(card!, slots[from])
        setPreview(null)
      }
    }

    function move(e: globalThis.PointerEvent) {
      if (e.pointerId !== pointerId || !floating) return
      floating.move(e)
      const index = slots.findIndex(
        (rect) =>
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom,
      )
      inside = index >= 0 || grid.contains(document.elementFromPoint(e.clientX, e.clientY))
      if (index < 0 || index === to) return
      to = index
      setPreview({ ids: moveItem(order, from, to), active: order[from]! })
    }

    cancel.current = cleanup
    window.addEventListener('pointermove', move, options)
    window.addEventListener(
      'pointerup',
      (e) => {
        if (e.pointerId !== pointerId) return
        move(e)
        if (floating && inside && from !== to) {
          floating.finish(card, slots[to])
          floating = undefined
          save(moveItem(order, from, to))
          setPreview(null)
        }
        cleanup()
      },
      options,
    )
    window.addEventListener(
      'pointercancel',
      (e) => {
        if (e.pointerId === pointerId) cleanup()
      },
      options,
    )
    window.addEventListener('blur', cleanup, options)
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') cleanup()
      },
      options,
    )
    grid.addEventListener(
      'touchmove',
      (e) => {
        if (slots.length && e.cancelable) e.preventDefault()
      },
      { ...options, passive: false },
    )
    grid.addEventListener('contextmenu', (e) => e.preventDefault(), options)
  }

  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (suppressClick.current && event.detail > 0) {
      event.preventDefault()
      event.stopPropagation()
      suppressClick.current = false
    }
  }

  return { preview, handlers: { onPointerDown, onClickCapture } }
}
