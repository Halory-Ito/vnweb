import { useLayoutEffect, useRef, type RefObject } from 'react'

// React 移动已有节点时可能中断 CSS 过渡。按游戏 ID 记录位置，换序后从上一帧继续滑动。
export function useTierShift(
  host: RefObject<HTMLDivElement | null>,
  pending: boolean,
  dragged?: string,
) {
  const previous = useRef(
    new Map<string, { x: number; y: number; dx: number; dy: number; animation?: Animation }>(),
  )
  const lastDrag = useRef<string | undefined>(undefined)
  useLayoutEffect(() => {
    const active = dragged ?? lastDrag.current
    lastDrag.current = dragged
    if (pending || !host.current || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      previous.current.clear()
      return
    }
    const positions: typeof previous.current = new Map()
    for (const el of host.current.querySelectorAll<HTMLElement>('[data-index]')) {
      const id = el.querySelector<HTMLElement>('[data-tier-game]')?.dataset.tierGame
      if (!id || id === active) continue
      const x = parseFloat(el.style.left)
      const y = parseFloat(el.style.top)
      const old = previous.current.get(id)
      let animation = old?.animation
      let dx = old?.dx ?? 0,
        dy = old?.dy ?? 0
      if (active && old && (old.x !== x || old.y !== y)) {
        const progress = Number(animation?.effect?.getComputedTiming().progress ?? 1)
        dx = old.x - x + dx * (1 - progress)
        dy = old.y - y + dy * (1 - progress)
        animation?.cancel()
        animation = el.animate(
          [{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }],
          { duration: 160, easing: 'ease-out' },
        )
      }
      positions.set(id, { x, y, dx, dy, animation })
    }
    previous.current = positions
  })
}
