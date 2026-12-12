import { useRef, useState, useLayoutEffect } from 'react'

const BUFFER_ROWS = 4
const THRESHOLD = 120
// Measure a small first batch before expanding to the actual viewport and buffer.
const INITIAL_BATCH = 24

function scrollParent(node: HTMLElement) {
  for (let parent = node.parentElement; parent; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent
  }
  return null
}

// 让 CSS 决定响应式列数。等高网格只挂载视口及前后缓冲行。
export function useGridWindow(count: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [windowed, setWindow] = useState({ start: 0, end: INITIAL_BATCH, top: 0, bottom: 0 })
  const active = count > THRESHOLD
  useLayoutEffect(() => {
    const grid = ref.current
    if (!grid || !active) return
    const viewport = scrollParent(grid)
    const target = viewport ?? window
    let frame = 0
    let columns = 1
    let stride = 0
    const update = () => {
      frame = 0
      if (!stride) return
      const offset = (viewport?.getBoundingClientRect().top ?? 0) - grid.getBoundingClientRect().top
      const height = viewport?.clientHeight ?? window.innerHeight
      const rows = Math.ceil(count / columns)
      const first = Math.min(rows - 1, Math.max(0, Math.floor(offset / stride) - BUFFER_ROWS))
      const last = Math.min(
        rows,
        Math.max(first + 1, Math.ceil((offset + height) / stride) + BUFFER_ROWS),
      )
      const start = first * columns
      const end = Math.min(count, last * columns)
      const top = first * stride
      const bottom = (rows - last) * stride
      setWindow((prev) =>
        prev.start === start && prev.end === end && prev.top === top && prev.bottom === bottom
          ? prev
          : { start, end, top, bottom },
      )
    }
    const measure = () => {
      const item = grid.firstElementChild
      if (!item || !grid.clientWidth) return
      const style = getComputedStyle(grid)
      columns = style.gridTemplateColumns.split(' ').length
      // 使用布局高度，避免入场缩放改变虚拟滚动的行距。
      const height =
        parseFloat(getComputedStyle(item).height) || item.getBoundingClientRect().height
      stride = height + (parseFloat(style.rowGap) || 0)
      update()
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(grid)
    if (viewport) observer.observe(viewport)
    target.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      target.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', measure)
    }
  }, [active, count])
  if (!active || windowed.start >= count)
    return { ref, active, start: 0, end: active ? INITIAL_BATCH : count, style: undefined }
  return {
    ref,
    active,
    start: windowed.start,
    end: windowed.end,
    style: { paddingTop: windowed.top, paddingBottom: windowed.bottom },
  }
}
