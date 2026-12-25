const LONG_PRESS_MS = 220
const MOVE_CANCEL_PX = 8

export function waitForDrag(
  { pointerId, clientX, clientY }: Pick<PointerEvent, 'pointerId' | 'clientX' | 'clientY'>,
  start: () => void,
  cancel: () => void,
) {
  const controller = new AbortController()
  const options = { signal: controller.signal }
  const timer = window.setTimeout(() => {
    stop()
    start()
  }, LONG_PRESS_MS)

  function stop() {
    window.clearTimeout(timer)
    controller.abort()
  }

  function abort(event: PointerEvent) {
    if (event.pointerId !== pointerId) return
    stop()
    cancel()
  }

  window.addEventListener(
    'pointermove',
    (event) => {
      if (Math.hypot(event.clientX - clientX, event.clientY - clientY) > MOVE_CANCEL_PX)
        abort(event)
    },
    options,
  )
  window.addEventListener('pointerup', abort, options)
  window.addEventListener('pointercancel', abort, options)
  return stop
}

export function moveItem<T>(items: readonly T[], from: number, to: number) {
  const next = [...items]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item!)
  return next
}
