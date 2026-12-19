import { useContext, useEffect, useRef } from 'react'

import { DanmakuContext } from './use-danmaku'

export function useDanmakuCanvas(video: HTMLVideoElement) {
  const ref = useRef<HTMLCanvasElement>(null)
  const state = useContext(DanmakuContext)
  const items = state?.items
  const options = state?.options
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !items?.length || !options) return
    let frame = 0
    let draw = () => {}
    const tick = () => {
      draw()
      if (!video.paused && !video.ended) frame = requestAnimationFrame(tick)
    }
    const sync = () => {
      cancelAnimationFrame(frame)
      tick()
    }
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = w * ratio
      canvas.height = h * ratio
      ctx.scale(ratio, ratio)
      const line = options.size + 6
      const lanes = Array<number>(Math.max(1, Math.floor((h * options.area) / 100 / line))).fill(0)
      const speed = (Math.max(100, w / 7) * options.speed) / 100
      ctx.font = '600 ' + options.size + 'px ' + getComputedStyle(canvas).fontFamily
      ctx.textBaseline = 'top'
      ctx.strokeStyle = 'rgba(0,0,0,.85)'
      ctx.lineWidth = 3
      ctx.lineJoin = 'round'
      ctx.globalAlpha = options.opacity / 100
      let maxAge = 0
      const rows = items.flatMap((item) => {
        const lane = lanes.findIndex((time) => time <= item.time)
        if (lane < 0) return []
        const width = ctx.measureText(item.text).width
        lanes[lane] = item.time + (width + 24) / speed
        maxAge = Math.max(maxAge, (w + width) / speed)
        return [{ ...item, y: lane * line + 3, width }]
      })
      draw = () => {
        ctx.clearRect(0, 0, w, h)
        const now = video.currentTime
        let lo = 0,
          hi = rows.length
        while (lo < hi) {
          const mid = (lo + hi) >>> 1
          if (rows[mid].time < now - maxAge) lo = mid + 1
          else hi = mid
        }
        for (let i = lo; i < rows.length && rows[i].time <= now; i++) {
          const row = rows[i]
          const x = w - (now - row.time) * speed
          if (x + row.width < 0) continue
          ctx.fillStyle = row.color
          ctx.strokeText(row.text, x, row.y)
          ctx.fillText(row.text, x, row.y)
        }
      }
      sync()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    const events = ['play', 'pause', 'seeked', 'seeking', 'ended']
    events.forEach((e) => video.addEventListener(e, sync))
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      events.forEach((e) => video.removeEventListener(e, sync))
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [items, options, video])
  return { ref, visible: !!items?.length }
}
