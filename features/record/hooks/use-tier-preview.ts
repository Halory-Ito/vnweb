import { useEffect, useState, type RefObject } from 'react'

import type { GameCardListItem } from '@/types/game'

export function useTierPreview(
  ref: RefObject<HTMLDivElement | null>,
  games: GameCardListItem[],
  disabled: boolean,
) {
  const [preview, setPreview] = useState<{
    game: GameCardListItem
    position: { left: number; top: number; width: number }
  }>()
  useEffect(() => {
    const el = ref.current
    if (!el || disabled) return
    const controller = new AbortController()
    const options = { signal: controller.signal }
    function hide() {
      setPreview(undefined)
    }
    function show(event: PointerEvent | FocusEvent) {
      if ('pointerType' in event && (event.pointerType !== 'mouse' || event.buttons)) return
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-tier-game]')
      if (!button || (event.type === 'focusin' && !button.matches(':focus-visible'))) return
      const game = games[Number(button.parentElement?.dataset.index)]
      if (!game) return
      const rect = button.getBoundingClientRect()
      const width = Math.min(
        rect.width * 1.2,
        window.innerWidth - 24,
        (window.innerHeight - 24) * 0.75,
      )
      const left = Math.min(rect.left + (rect.width - width) / 2, window.innerWidth - width - 12)
      const top = Math.min(rect.top - 16, window.innerHeight - (width * 4) / 3 - 12)
      setPreview({ game, position: { left: Math.max(12, left), top: Math.max(12, top), width } })
    }
    el.addEventListener('pointerover', show, options)
    el.addEventListener('pointerout', hide, options)
    el.addEventListener('focusin', show, options)
    el.addEventListener('focusout', hide, options)
    el.addEventListener('click', hide, options)
    el.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') hide()
      },
      options,
    )
    window.addEventListener('scroll', hide, { ...options, capture: true })
    window.addEventListener('resize', hide, options)
    window.addEventListener('blur', hide, options)
    return () => {
      controller.abort()
      hide()
    }
  }, [ref, games, disabled])
  return disabled ? undefined : preview
}
