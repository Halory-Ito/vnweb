import { seededUnit } from './visualizer-text-utils'

import type { VisualizerCanvasState } from './visualizer-canvas-types'

function drawGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  teeth: number,
  angle: number,
  stroke: string,
  fill: string,
) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(angle)

  const outer = radius + Math.max(4, radius * 0.09)
  const inner = radius * 0.72
  ctx.beginPath()
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2
    const a1 = ((i + 0.32) / teeth) * Math.PI * 2
    const a2 = ((i + 0.5) / teeth) * Math.PI * 2
    const a3 = ((i + 0.82) / teeth) * Math.PI * 2
    if (i === 0) ctx.moveTo(Math.cos(a0) * radius, Math.sin(a0) * radius)
    else ctx.lineTo(Math.cos(a0) * radius, Math.sin(a0) * radius)
    ctx.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer)
    ctx.lineTo(Math.cos(a2) * outer, Math.sin(a2) * outer)
    ctx.lineTo(Math.cos(a3) * radius, Math.sin(a3) * radius)
  }
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = stroke
  ctx.lineWidth = 1.25
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(0, 0, inner, 0, Math.PI * 2)
  ctx.stroke()

  const spokes = 6
  for (let s = 0; s < spokes; s++) {
    const a = (s / spokes) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * (radius * 0.2), Math.sin(a) * (radius * 0.2))
    ctx.lineTo(Math.cos(a) * inner, Math.sin(a) * inner)
    ctx.stroke()
  }

  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2)
  ctx.fillStyle = stroke
  ctx.fill()
  ctx.restore()
}

export function drawPendoloCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  state: VisualizerCanvasState,
  activeIndex: number,
  palette: [string, string, string, string],
  isPlaying: boolean,
) {
  ctx.clearRect(0, 0, width, height)
  const cx = width * 0.5
  const cy = height * 0.5
  const baseR = Math.min(width, height) * 0.34
  const targetGear = Math.max(0, activeIndex) * 0.26
  state.gearAngle += (targetGear - state.gearAngle) * 0.1
  const stepAngle = state.gearAngle + phase * (isPlaying ? 0.14 : 0.02)

  ctx.strokeStyle = `${palette[1]}32`
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(cx, cy, baseR * 1.18, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = `${palette[0]}24`
  ctx.beginPath()
  ctx.arc(cx, cy, baseR * 1.38, 0, Math.PI * 2)
  ctx.stroke()

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2
    const major = i % 5 === 0
    const r0 = baseR * (major ? 1.1 : 1.14)
    const r1 = baseR * 1.18
    ctx.strokeStyle = major ? `${palette[1]}78` : `${palette[2]}44`
    ctx.lineWidth = major ? 1.8 : 1
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
    ctx.stroke()
  }

  drawGear(ctx, cx, cy, baseR * 0.86, 36, stepAngle, `${palette[1]}42`, `${palette[0]}12`)
  drawGear(
    ctx,
    cx - baseR * 0.84,
    cy + baseR * 0.62,
    baseR * 0.44,
    18,
    -stepAngle * 1.8,
    `${palette[0]}45`,
    `${palette[1]}10`,
  )
  drawGear(
    ctx,
    cx + baseR * 0.86,
    cy - baseR * 0.54,
    baseR * 0.36,
    14,
    Math.sin(phase * 2.4) * 0.9,
    `${palette[3]}48`,
    `${palette[2]}12`,
  )
}

export function drawSonnetCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  palette: [string, string, string, string],
) {
  ctx.clearRect(0, 0, width, height)
  // 连续缓动的诗稿暖光晕（不随切句跳变）
  const cx = width * (0.5 + Math.sin(phase * 0.16) * 0.22)
  const cy = height * (0.48 + Math.cos(phase * 0.13) * 0.18)
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.44)
  grad.addColorStop(0, `${palette[1]}28`)
  grad.addColorStop(0.6, `${palette[0]}10`)
  grad.addColorStop(1, 'transparent')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, width, height)

  const insetX = Math.max(24, width * 0.06)
  const insetY = Math.max(24, height * 0.08)
  ctx.strokeStyle = `${palette[2]}28`
  ctx.lineWidth = 1
  ctx.strokeRect(insetX, insetY, width - insetX * 2, height - insetY * 2)

  const lineY = height * (0.24 + Math.sin(phase * 0.22) * 0.03)
  ctx.beginPath()
  ctx.moveTo(insetX, lineY)
  ctx.lineTo(insetX + width * 0.18, lineY)
  ctx.moveTo(width - insetX - width * 0.18, height - lineY)
  ctx.lineTo(width - insetX, height - lineY)
  ctx.stroke()
}

export function drawTemperaCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  palette: [string, string, string, string],
) {
  ctx.clearRect(0, 0, width, height)

  // 连续缓慢漂移的版画色块（不随歌词切换跳动重置）
  for (let i = 0; i < 4; i++) {
    const bx = 0.1 + seededUnit(19, i * 3 + 1) * 0.56
    const by = 0.12 + seededUnit(19, i * 3 + 2) * 0.52
    const x = width * bx + Math.sin(phase * (0.18 + i * 0.04) + i * 1.4) * (width * 0.05)
    const y = height * by + Math.cos(phase * (0.15 + i * 0.03) + i * 1.1) * (height * 0.05)
    const w = width * (0.2 + seededUnit(19, i * 3 + 3) * 0.22)
    const h = height * (0.18 + seededUnit(19, i * 3 + 4) * 0.22)
    ctx.fillStyle = `${palette[i % 4]}24`
    if (i === 1) {
      ctx.beginPath()
      ctx.arc(x + w * 0.4, y + h * 0.4, Math.min(w, h) * 0.52, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, 8)
      ctx.fill()
    }
  }

  const spacing = 22
  const startX = Math.floor(width * 0.56)
  const endY = Math.floor(height * 0.46)
  ctx.fillStyle = `${palette[1]}24`
  for (let x = startX; x < width - 24; x += spacing) {
    for (let y = 32; y < endY; y += spacing) {
      const r = 1.6 + Math.sin(phase * 1.2 + (x + y) * 0.02) * 0.65
      ctx.beginPath()
      ctx.arc(x, y, Math.max(0.8, r), 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

export function drawCladdaghCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  palette: [string, string, string, string],
  isPlaying: boolean,
) {
  ctx.clearRect(0, 0, width, height)
  const cx = width * 0.5
  const cy = height * 0.5
  const rx = Math.min(width * 0.4, 420)
  const ry = Math.min(height * 0.24, 210)
  const pulse = isPlaying ? 0.5 + 0.5 * Math.sin(phase * 3.4) : 0.2

  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(-0.24)
  for (let i = 0; i < 2; i++) {
    ctx.strokeStyle = `${palette[i % 4]}${i === 0 ? '48' : '24'}`
    ctx.lineWidth = i === 0 ? 1.6 : 1
    ctx.beginPath()
    ctx.ellipse(0, 0, rx * (1 + i * 0.14), ry * (1 + i * 0.14), 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  const beamHalf = Math.max(width, height) * (0.28 + pulse * 0.1)
  const beamGrad = ctx.createLinearGradient(-beamHalf, 0, beamHalf, 0)
  beamGrad.addColorStop(0, 'transparent')
  beamGrad.addColorStop(0.5, `${palette[1]}${Math.round(50 + pulse * 70).toString(16)}`)
  beamGrad.addColorStop(1, 'transparent')
  ctx.strokeStyle = beamGrad
  ctx.lineWidth = 2 + pulse * 2
  ctx.beginPath()
  ctx.moveTo(-beamHalf, 0)
  ctx.lineTo(beamHalf, 0)
  ctx.stroke()
  ctx.restore()
}

export function drawDioramaCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  state: VisualizerCanvasState,
  palette: [string, string, string, string],
) {
  ctx.clearRect(0, 0, width, height)
  const horizonY = height * 0.56
  const cx = width * 0.5

  ctx.strokeStyle = `${palette[0]}28`
  ctx.lineWidth = 1
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath()
    ctx.moveTo(cx + i * 36, horizonY)
    ctx.lineTo(cx + i * (width * 0.16), height)
    ctx.stroke()
  }
  for (let r = 0; r < 7; r++) {
    const t = ((r / 7 + phase * 0.12) % 1) ** 1.85
    const y = horizonY + t * (height - horizonY)
    ctx.strokeStyle = `${palette[1]}${Math.round(14 + t * 34)
      .toString(16)
      .padStart(2, '0')}`
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }

  for (let k = 0; k < 3; k++) {
    const prog = (phase * 0.28 + k * 0.33) % 1
    const alpha = Math.round((1 - prog) * 75)
      .toString(16)
      .padStart(2, '0')
    ctx.strokeStyle = `${palette[k % 4]}${alpha}`
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.ellipse(
      cx,
      horizonY + height * 0.12,
      prog * width * 0.38,
      prog * height * 0.1,
      0,
      0,
      Math.PI * 2,
    )
    ctx.stroke()
  }

  for (const p of state.particles) {
    p.y = (p.y - p.vy * 0.4 + horizonY) % Math.max(120, horizonY)
    ctx.fillStyle = `${palette[p.colorIdx]}64`
    ctx.fillRect(p.x, p.y, p.r * 1.2, p.r * 1.2)
  }
}
