import { useLayoutEffect, useRef, useState } from 'react'

type Layout = {
  width: number
  height: number
  columns: number
  step: number
  gap: number
  horizontal: boolean
  first: number
  end: number
}

export function useTierWindow(count: number, pending: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<Layout>()
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fine = matchMedia('(hover:hover) and (pointer:fine)')
    let frame = 0
    let first = -1,
      end = -1
    let update = () => {}
    const measure = () => {
      cancelAnimationFrame(frame)
      frame = 0
      const css = getComputedStyle(el)
      const horizontal = pending && css.getPropertyValue('--tier-axis').trim() !== 'vertical'
      const gap = parseFloat(css.columnGap) || 0
      const available = el.clientWidth - 2 * parseFloat(css.paddingLeft)
      const view = el.clientHeight - 2 * parseFloat(css.paddingTop)
      if (available <= 0 || view <= 0) return
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
      const width = pending
        ? horizontal
          ? rem * 4
          : (available - gap) / 2
        : Math.min(view, rem * 7.5) * 0.75
      const height = (width * 4) / 3
      const columns = pending
        ? horizontal
          ? 1
          : 2
        : Math.max(1, Math.floor((available + gap) / (width + gap)))
      const step = horizontal
        ? width + gap
        : pending && fine.matches
          ? height - width * 0.98
          : height + gap
      first = -1
      update = () => {
        frame = 0
        const extent = (Math.ceil(count / columns) - 1) * step + (horizontal ? width : height)
        const limit = Math.max(0, extent - (horizontal ? available : view))
        const offset = Math.min(limit, Math.max(0, horizontal ? el.scrollLeft : el.scrollTop))
        const start = Math.max(0, Math.floor(offset / step) - 5) * columns
        const stop = Math.min(
          count,
          (Math.ceil((offset + (horizontal ? available : view)) / step) + 4) * columns,
        )
        if (start === first && stop === end) return
        first = start
        end = stop
        setLayout({ width, height, columns, step, gap, horizontal, first, end })
      }
      update()
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    fine.addEventListener('change', measure)
    el.addEventListener('scroll', schedule, { passive: true })
    measure()
    return () => {
      observer.disconnect()
      fine.removeEventListener('change', measure)
      el.removeEventListener('scroll', schedule)
      cancelAnimationFrame(frame)
    }
  }, [count, pending])
  return { ref, layout }
}
