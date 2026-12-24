import type { MouseInput } from '../capture-api'

const DOUBLE_CLICK_MS = 280
type Point = { x: number; y: number }

export function createPointerClicks() {
  let pending:
    | {
        position: Point
        screen: Point
        time: number
        timer: ReturnType<typeof setTimeout>
        send: (input: MouseInput) => void
      }
    | undefined
  function cancel() {
    clearTimeout(pending?.timer)
    pending = undefined
  }
  function flush() {
    const first = pending
    cancel()
    if (first) first.send({ ...first.position, action: 'left' })
  }
  function click(
    position: Point,
    event: Pick<PointerEvent, 'clientX' | 'clientY' | 'timeStamp' | 'pointerType'>,
    send: (input: MouseInput) => void,
  ) {
    const screen = { x: event.clientX, y: event.clientY }
    const first = pending
    if (
      first &&
      event.timeStamp - first.time <= DOUBLE_CLICK_MS &&
      Math.hypot(screen.x - first.screen.x, screen.y - first.screen.y) <=
        (event.pointerType === 'touch' ? 16 : 5)
    ) {
      cancel()
      send({ ...first.position, action: 'doubleLeft' })
      return
    }
    flush()
    pending = {
      position,
      screen,
      time: event.timeStamp,
      send,
      timer: setTimeout(flush, DOUBLE_CLICK_MS),
    }
  }
  return { click, flush, cancel }
}
