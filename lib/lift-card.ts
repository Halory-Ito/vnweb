import type { PointerEvent as ReactPointerEvent } from 'react'

export function lift(
  event: ReactPointerEvent<HTMLElement>,
  source: HTMLElement,
  attribute: string,
  raise = false,
) {
  const rect = source.getBoundingClientRect()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const ghost = source.cloneNode(true) as HTMLElement
  ghost.removeAttribute(attribute)
  ghost.setAttribute('aria-hidden', 'true')
  ghost.inert = true
  const offsetX = event.clientX - rect.left
  const offsetY = event.clientY - rect.top
  Object.assign(ghost.style, {
    position: 'fixed',
    left: '0',
    top: '0',
    width: rect.width + 'px',
    height: rect.height + 'px',
    pointerEvents: 'none',
    zIndex: '100',
    margin: '0',
    transformOrigin: 'center',
    transition: 'none',
    animation: 'none',
  })
  let x = rect.left,
    y = rect.top
  let frame = 0
  function paint() {
    frame = 0
    ghost.style.translate = x + 'px ' + y + 'px'
  }
  paint()
  const move = (e: PointerEvent) => {
    x = e.clientX - offsetX
    y = e.clientY - offsetY
    if (!frame) frame = requestAnimationFrame(paint)
  }
  document.body.append(ghost)
  const liftAnimation =
    !reduced && raise
      ? ghost.animate([{ scale: 1 }, { scale: 1.035 }], {
          duration: 140,
          easing: 'ease-out',
          fill: 'forwards',
        })
      : undefined
  return {
    ghost,
    move,
    finish: (target?: HTMLElement, destination?: DOMRect) => {
      if (frame) {
        cancelAnimationFrame(frame)
        paint()
      }
      if (!target || reduced || !target.isConnected) {
        ghost.remove()
        return
      }
      liftAnimation?.reverse()
      const dest = destination ?? target.getBoundingClientRect()
      const dx = dest.left + (dest.width - rect.width) / 2 - x
      const dy = dest.top + (dest.height - rect.height) / 2 - y
      const end = 'translate(' + dx + 'px,' + dy + 'px) scale(' + dest.width / rect.width + ')'
      const timing = { duration: 200, easing: 'ease-out' }
      target.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], timing)
      const landing = ghost.animate(
        [{ transform: 'none' }, { transform: end, opacity: 0.85 }],
        timing,
      )
      landing.onfinish = landing.oncancel = () => ghost.remove()
    },
  }
}
