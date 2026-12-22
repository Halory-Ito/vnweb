import type { VisualizerCanvasState } from './visualizer-canvas-types'

export type {
  CanvasParticle,
  FireworkSpark,
  VisualizerCanvasState,
} from './visualizer-canvas-types'
export { createCanvasState } from './visualizer-canvas-types'

export function spawnFireworkBurst(
  state: VisualizerCanvasState,
  width: number,
  height: number,
  palette: [string, string, string, string],
) {
  if (width <= 0 || height <= 0) return
  const onLeft = Math.random() < 0.5
  const cx = width * (onLeft ? 0.12 + Math.random() * 0.22 : 0.66 + Math.random() * 0.22)
  const cy = height * (0.18 + Math.random() * 0.42)
  const color = palette[Math.floor(Math.random() * palette.length)]
  const count = 28 + Math.floor(Math.random() * 9)

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22
    const speed = 1.4 + Math.random() * 3.4
    state.sparks.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.5,
      life: 0,
      maxLife: 48 + Math.random() * 36,
      size: 1.4 + Math.random() * 1.8,
      color,
    })
  }
  if (state.sparks.length > 140) {
    state.sparks.splice(0, state.sparks.length - 140)
  }
  state.lastBurstAt = performance.now()
}

export function drawMonetCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  palette: [string, string, string, string],
  isPlaying: boolean,
) {
  ctx.clearRect(0, 0, width, height)
  for (let i = 0; i < 5; i++) {
    const angle = phase * (0.14 + i * 0.03) + i * 1.35
    const cx = width * (0.5 + Math.cos(angle) * (0.28 + (i % 2) * 0.08))
    const cy = height * (0.5 + Math.sin(angle * 0.85) * (0.25 + (i % 3) * 0.06))
    const radius = Math.max(width, height) * (0.28 + (i % 2) * 0.12)
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
    grad.addColorStop(0, `${palette[i % 4]}50`)
    grad.addColorStop(0.55, `${palette[(i + 1) % 4]}20`)
    grad.addColorStop(1, 'transparent')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.fill()
  }

  const bars = 48
  const maxBarH = Math.min(72, height * 0.12)
  const step = width / bars
  const barW = Math.max(2, step * 0.52)
  const ampScale = isPlaying ? 1 : 0.14

  for (let i = 0; i < bars; i++) {
    const norm = i / (bars - 1)
    const envelope = Math.sin(norm * Math.PI)
    const wave =
      0.45 + 0.32 * Math.sin(phase * 3.1 + i * 0.42) + 0.23 * Math.cos(phase * 5.2 - i * 0.71)
    const h = Math.max(3, maxBarH * Math.abs(wave) * (0.35 + 0.65 * envelope) * ampScale)
    const x = i * step + (step - barW) / 2
    const y = height - h
    const grad = ctx.createLinearGradient(x, y, x, height)
    grad.addColorStop(0, `${palette[i % 4]}88`)
    grad.addColorStop(1, `${palette[(i + 1) % 4]}18`)
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.roundRect(x, y, barW, h, barW / 2)
    ctx.fill()
  }
}

export function drawLumiereCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  state: VisualizerCanvasState,
  palette: [string, string, string, string],
) {
  // Folia 绘光暗场底（darkField）：衬托体积光束与舞台烟雾
  const stageGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.15,
    0,
    width * 0.5,
    height * 0.6,
    Math.max(width, height) * 0.85,
  )
  stageGrad.addColorStop(0, '#141724')
  stageGrad.addColorStop(0.6, '#090b12')
  stageGrad.addColorStop(1, '#040508')
  ctx.fillStyle = stageGrad
  ctx.fillRect(0, 0, width, height)

  // 舞台烟雾层
  for (let i = 0; i < 3; i++) {
    const sx = width * (0.25 + i * 0.25 + Math.sin(phase * 0.18 + i * 1.4) * 0.08)
    const sy = height * (0.55 + Math.cos(phase * 0.14 + i) * 0.12)
    const sr = Math.max(width, height) * 0.34
    const fog = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr)
    fog.addColorStop(0, `${palette[2]}14`)
    fog.addColorStop(1, 'transparent')
    ctx.fillStyle = fog
    ctx.beginPath()
    ctx.arc(sx, sy, sr, 0, Math.PI * 2)
    ctx.fill()
  }

  // 顶部斜射 4 道舞台体积光束
  for (let i = 0; i < 4; i++) {
    const sway = Math.sin(phase * (0.28 + i * 0.07) + i * 1.1) * (width * 0.07)
    const topX = width * (0.1 + i * 0.22) + sway * 0.3
    const botX = topX + width * (0.18 + (i % 2) * 0.08) + sway
    const spreadTop = 28 + i * 12
    const spreadBot = 170 + i * 44

    ctx.beginPath()
    ctx.moveTo(topX - spreadTop, 0)
    ctx.lineTo(topX + spreadTop, 0)
    ctx.lineTo(botX + spreadBot, height)
    ctx.lineTo(botX - spreadBot, height)
    ctx.closePath()

    const grad = ctx.createLinearGradient(topX, 0, botX, height)
    grad.addColorStop(0, `${palette[i % 4]}44`)
    grad.addColorStop(0.55, `${palette[i % 4]}18`)
    grad.addColorStop(1, 'transparent')
    ctx.fillStyle = grad
    ctx.fill()
  }

  for (const p of state.particles) {
    p.x = (p.x + p.vx * 0.85 + width) % width
    p.y = (p.y - p.vy * 0.55 + height) % height
    ctx.fillStyle = `${palette[p.colorIdx]}99`
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r * 0.65, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function drawFumeCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  state: VisualizerCanvasState,
  palette: [string, string, string, string],
) {
  ctx.clearRect(0, 0, width, height)
  for (let i = 0; i < 4; i++) {
    const cx = width * (0.2 + i * 0.2 + Math.sin(phase * 0.12 + i * 1.6) * 0.08)
    const cy = height * (0.35 + (i % 2) * 0.28 + Math.cos(phase * 0.09 + i) * 0.12)
    const r = Math.max(width, height) * (0.3 + (i % 2) * 0.08)
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    grad.addColorStop(0, `${palette[i % 4]}32`)
    grad.addColorStop(1, 'transparent')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
  }
  for (const p of state.particles) {
    p.x = (p.x + p.vx * 0.7 + width) % width
    p.y = (p.y - p.vy * 0.45 + height) % height
    ctx.fillStyle = `${palette[p.colorIdx]}55`
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r * 0.5, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function drawPartitaCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  palette: [string, string, string, string],
) {
  ctx.clearRect(0, 0, width, height)
  for (let i = 0; i < 5; i++) {
    const y = height * (0.16 + i * 0.16) + Math.sin(phase * 0.25 + i) * 14
    const grad = ctx.createLinearGradient(0, y, width, y)
    grad.addColorStop(0, 'transparent')
    grad.addColorStop(0.25 + (i % 3) * 0.15, `${palette[i % 4]}26`)
    grad.addColorStop(1, 'transparent')
    ctx.fillStyle = grad
    ctx.fillRect(0, y - 28, width, 56)

    ctx.strokeStyle = `${palette[i % 4]}28`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }
}

export function drawHanabiCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  state: VisualizerCanvasState,
  palette: [string, string, string, string],
  isPlaying: boolean,
) {
  // Folia 花火深邃夜空底（#0b0d24）+ 持续上升环境星尘
  const sky = ctx.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, '#07091b')
  sky.addColorStop(0.65, '#0f1330')
  sky.addColorStop(1, '#1a1438')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)

  for (const p of state.particles) {
    p.y = (p.y - p.vy * (isPlaying ? 1.15 : 0.2) + height) % height
    ctx.fillStyle = `${palette[p.colorIdx]}48`
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2)
    ctx.fill()
  }

  if (isPlaying && performance.now() - state.lastBurstAt > 2600 && state.sparks.length < 22) {
    spawnFireworkBurst(state, width, height, palette)
  }

  for (let i = state.sparks.length - 1; i >= 0; i--) {
    const s = state.sparks[i]
    s.life += 1
    if (s.life >= s.maxLife) {
      state.sparks.splice(i, 1)
      continue
    }
    const prevX = s.x
    const prevY = s.y
    s.vx *= 0.985
    s.vy = s.vy * 0.985 + 0.032
    s.x += s.vx
    s.y += s.vy

    const alpha = Math.max(0, 1 - s.life / s.maxLife)
    ctx.globalAlpha = alpha * (0.7 + 0.3 * Math.sin(phase * 12 + i))
    ctx.strokeStyle = s.color
    ctx.lineWidth = Math.max(1, s.size * 0.75 * alpha)
    ctx.beginPath()
    ctx.moveTo(prevX, prevY)
    ctx.lineTo(s.x, s.y)
    ctx.stroke()

    ctx.fillStyle = s.color
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.size * (0.6 + 0.4 * alpha), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

export function drawClassicCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  state: VisualizerCanvasState,
  palette: [string, string, string, string],
) {
  ctx.clearRect(0, 0, width, height)
  for (let i = 0; i < 3; i++) {
    const cx = width * (0.3 + i * 0.22 + Math.sin(phase * 0.22 + i * 1.9) * 0.12)
    const cy = height * (0.48 + Math.cos(phase * 0.18 + i * 2.1) * 0.16)
    const r = Math.min(width, height) * (0.34 + i * 0.06)
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    grad.addColorStop(0, `${palette[i % 4]}34`)
    grad.addColorStop(1, 'transparent')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
  }

  for (const p of state.particles) {
    p.x = (p.x + Math.sin(phase + p.y * 0.01) * 0.3 + width) % width
    p.y = (p.y - p.vy * 0.5 + height) % height
    ctx.fillStyle = `${palette[p.colorIdx]}66`
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r * 0.55, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function drawCadenzaCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  state: VisualizerCanvasState,
  palette: [string, string, string, string],
) {
  ctx.clearRect(0, 0, width, height)
  const cx = width * 0.5 + Math.sin(phase * 0.25) * width * 0.08
  const cy = height * 0.48 + Math.cos(phase * 0.2) * height * 0.06
  for (let i = 0; i < 3; i++) {
    const radius = Math.min(width, height) * (0.18 + i * 0.12) + Math.sin(phase * 0.7 + i) * 14
    ctx.strokeStyle = `${palette[i % 4]}26`
    ctx.lineWidth = 1.25
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.stroke()
  }

  for (const p of state.particles) {
    p.x = (p.x + p.vx * 0.55 + width) % width
    p.y = (p.y + Math.sin(phase * 0.6 + p.x * 0.01) * 0.28 + height) % height
    ctx.fillStyle = `${palette[p.colorIdx]}70`
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function drawTiltCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  palette: [string, string, string, string],
) {
  ctx.clearRect(0, 0, width, height)
  ctx.save()
  ctx.translate(width * 0.5, height * 0.5)
  ctx.rotate(-0.14 + Math.sin(phase * 0.2) * 0.03)
  for (let i = -2; i <= 2; i++) {
    const y = i * (height * 0.16) + Math.sin(phase * 0.45 + i) * 18
    const grad = ctx.createLinearGradient(-width, y, width, y)
    grad.addColorStop(0, 'transparent')
    grad.addColorStop(0.5, `${palette[(i + 4) % 4]}26`)
    grad.addColorStop(1, 'transparent')
    ctx.fillStyle = grad
    ctx.fillRect(-width, y - 34, width * 2, 68)
  }
  ctx.restore()
}

export function drawCappellaCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  state: VisualizerCanvasState,
  palette: [string, string, string, string],
) {
  ctx.clearRect(0, 0, width, height)
  for (let i = 0; i < 4; i++) {
    const cx = width * (0.18 + i * 0.22)
    const cy = height * (0.28 + ((i + 1) % 2) * 0.42 + Math.sin(phase * 0.35 + i) * 0.06)
    const r = Math.min(width, height) * (0.16 + (i % 2) * 0.08)
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    grad.addColorStop(0, `${palette[i % 4]}2c`)
    grad.addColorStop(1, 'transparent')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
  }

  for (const p of state.particles) {
    p.y = (p.y - p.vy * 0.6 + height) % height
    ctx.strokeStyle = `${palette[p.colorIdx]}40`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2)
    ctx.stroke()
  }
}
