import { seededUnit } from './visualizer-text-utils'

import type { VisualizerCanvasState } from './visualizer-canvas-types'

/** 町景：雨夜霓虹街角、高楼剪影、招牌光柱与湿路面倒影 */
export function drawMachiCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  state: VisualizerCanvasState,
  palette: [string, string, string, string],
  isPlaying: boolean,
) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height)
  skyGrad.addColorStop(0, '#070b18')
  skyGrad.addColorStop(0.62, '#131830')
  skyGrad.addColorStop(1, '#090c16')
  ctx.fillStyle = skyGrad
  ctx.fillRect(0, 0, width, height)

  const horizon = height * 0.72
  // 建筑楼群与亮窗
  const buildingCount = 11
  const bw = width / buildingCount
  for (let i = 0; i < buildingCount; i++) {
    const bh = height * (0.26 + seededUnit(i + 7, 1) * 0.34)
    const x = i * bw - 4
    const y = horizon - bh
    ctx.fillStyle = i % 2 === 0 ? '#0d1326' : '#111830'
    ctx.fillRect(x, y, bw + 8, bh)

    // 霓虹竖灯条
    const neonColor = palette[i % 4]
    const flicker = 0.65 + 0.35 * Math.sin(phase * (2.2 + (i % 3)) + i * 1.7)
    ctx.fillStyle = neonColor
    ctx.globalAlpha = 0.45 * flicker
    ctx.fillRect(x + bw * 0.14, y + 18, 3, Math.min(84, bh * 0.45))

    // 建筑窗格
    ctx.globalAlpha = 0.25
    const cols = 3
    const rows = Math.floor(bh / 26)
    for (let r = 1; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (seededUnit(i * 31 + r * 7 + c, 4) > 0.66) {
          ctx.fillStyle = seededUnit(i + r, 9) > 0.5 ? '#fde68a' : neonColor
          ctx.fillRect(x + 12 + c * (bw * 0.26), y + r * 22, bw * 0.14, 7)
        }
      }
    }
    ctx.globalAlpha = 1
  }

  // 湿路面与竖向霓虹倒影
  const roadGrad = ctx.createLinearGradient(0, horizon, 0, height)
  roadGrad.addColorStop(0, '#0f162b')
  roadGrad.addColorStop(1, '#060811')
  ctx.fillStyle = roadGrad
  ctx.fillRect(0, horizon, width, height - horizon)

  for (let i = 0; i < 8; i++) {
    const rx = width * (0.08 + i * 0.12)
    const col = palette[i % 4]
    const shimmer = Math.sin(phase * 2.8 + i) * 10
    const grad = ctx.createLinearGradient(rx, horizon, rx, height)
    grad.addColorStop(0, `${col}52`)
    grad.addColorStop(0.55, `${col}18`)
    grad.addColorStop(1, 'transparent')
    ctx.fillStyle = grad
    ctx.fillRect(rx - 14 + shimmer * 0.25, horizon + 4, 28, (height - horizon) * 0.85)
  }

  // 斜飞细雨丝
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.22)'
  ctx.lineWidth = 1
  const speed = isPlaying ? 9 : 2.5
  for (const d of state.drops) {
    d.y = (d.y + d.vy * speed) % height
    d.x = (d.x - 0.9 + width) % width
    ctx.beginPath()
    ctx.moveTo(d.x, d.y)
    ctx.lineTo(d.x - 4, d.y + 16)
    ctx.stroke()
  }
}

/** 雾笺：雨夜起雾公交车窗、窗外散景车灯与滑落凝结水珠 */
export function drawNebbiaCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  state: VisualizerCanvasState,
  palette: [string, string, string, string],
  isPlaying: boolean,
) {
  ctx.fillStyle = '#0c1220'
  ctx.fillRect(0, 0, width, height)

  // 窗外缓缓掠过的夜景散景光斑（路灯、霓虹、车灯）
  for (let i = 0; i < 12; i++) {
    const speed = 18 + (i % 4) * 14
    const x = width - (((phase * speed + i * 160) % (width + 260)) - 130)
    const y = height * (0.2 + seededUnit(i + 3, 2) * 0.62)
    const r = 42 + (i % 5) * 28
    const color = palette[i % 4]
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, `${color}55`)
    grad.addColorStop(0.5, `${color}22`)
    grad.addColorStop(1, 'transparent')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // 半透明凝雾层
  ctx.fillStyle = 'rgba(186, 206, 232, 0.14)'
  ctx.fillRect(0, 0, width, height)

  // 车窗滑落水珠（带微小高光）
  const dropStep = isPlaying ? 1 : 0.25
  for (const d of state.drops) {
    d.y = (d.y + d.vy * dropStep) % height
    const wx = d.x + Math.sin(phase * 0.8 + d.wobble) * 1.4
    ctx.fillStyle = `rgba(226, 238, 255, ${d.alpha * 0.55})`
    ctx.beginPath()
    ctx.arc(wx, d.y, d.r, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = `rgba(255, 255, 255, ${d.alpha * 0.85})`
    ctx.beginPath()
    ctx.arc(wx - d.r * 0.28, d.y - d.r * 0.28, Math.max(0.7, d.r * 0.28), 0, Math.PI * 2)
    ctx.fill()
  }
}

/** 隐喻：水墨融球对撞、粒子物理草稿线稿、半调网点与四角裁切标记（连续缓动不随切句跳闪） */
export function drawMetaphorCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  palette: [string, string, string, string],
  isDark: boolean,
) {
  const paper = isDark ? '#0e1117' : '#f4f0e6'
  const ink = isDark ? '#e6e2d8' : '#171922'
  const accent = palette[1]

  ctx.fillStyle = paper
  ctx.fillRect(0, 0, width, height)

  const cx = width * (0.5 + Math.sin(phase * 0.14) * 0.2)
  const cy = height * (0.5 + Math.cos(phase * 0.11) * 0.14)
  ctx.strokeStyle = `${ink}24`
  ctx.lineWidth = 1
  ctx.setLineDash([4, 6])
  ctx.beginPath()
  ctx.ellipse(cx, cy, width * 0.24, height * 0.16, 0.35 + phase * 0.04, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.beginPath()
  const waveY = height * 0.24
  for (let x = width * 0.1; x <= width * 0.36; x += 6) {
    const y = waveY + Math.sin((x - width * 0.1) * 0.12 + phase * 1.8) * 5
    if (x === width * 0.1) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()

  const cycle = (phase * 0.32) % 1
  const spread = Math.abs(cycle - 0.5) * 2
  const dx = spread * Math.min(width * 0.18, 160)
  const blobR = 26 + (1 - spread) * 22
  ctx.fillStyle = `${ink}20`
  ctx.beginPath()
  ctx.arc(cx - dx, cy, blobR, 0, Math.PI * 2)
  ctx.arc(cx + dx, cy, blobR * 0.85, 0, Math.PI * 2)
  ctx.fill()

  if (spread < 0.35) {
    const ringR = (0.35 - spread) * 420
    ctx.strokeStyle = `${accent}66`
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2)
    ctx.stroke()
  }

  const m = 24
  const len = 14
  ctx.strokeStyle = `${ink}55`
  ctx.lineWidth = 1.25
  const corners = [
    [m, m, 1, 1],
    [width - m, m, -1, 1],
    [m, height - m, 1, -1],
    [width - m, height - m, -1, -1],
  ] as const
  for (const [x, y, sx, sy] of corners) {
    ctx.beginPath()
    ctx.moveTo(x, y + sy * len)
    ctx.lineTo(x, y)
    ctx.lineTo(x + sx * len, y)
    ctx.stroke()
  }
}

/** 调谐：字符画风景（星空/山坡/营火）+ 像素聆听小角色随节奏律动 */
export function drawTuneCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  palette: [string, string, string, string],
  isPlaying: boolean,
  isDark: boolean,
) {
  ctx.fillStyle = isDark ? '#0b0f19' : '#f2efe8'
  ctx.fillRect(0, 0, width, height)

  const ink = isDark ? '#cbd5e1' : '#334155'
  const accent = palette[0]
  const groundY = Math.floor(height * 0.72)

  // 字符画星空与远山
  ctx.font = '13px monospace'
  ctx.textBaseline = 'top'
  const cols = Math.min(72, Math.max(28, Math.floor(width / 18)))
  const stepX = width / cols

  for (let c = 0; c < cols; c++) {
    const starSeed = seededUnit(c + 13, 1)
    if (starSeed > 0.58) {
      const sy = Math.floor(seededUnit(c + 13, 2) * (groundY - 90)) + 28
      const blink = Math.sin(phase * 2.4 + c * 0.9) > 0.25
      ctx.fillStyle = blink ? accent : `${ink}55`
      ctx.fillText(blink ? '*' : '.', c * stepX, sy)
    }

    // 远山字符轮廓
    const hill = Math.floor(Math.sin(c * 0.22 + phase * 0.2) * 28 + Math.cos(c * 0.11) * 22 + 44)
    ctx.fillStyle = `${ink}44`
    ctx.fillText('^', c * stepX, groundY - hill)
    ctx.fillStyle = `${ink}66`
    ctx.fillText(c % 3 === 0 ? '~' : '-', c * stepX, groundY)
  }

  // 像素聆听小角色（站立于地平线上，随节拍轻点头与踏步）
  const px = 6
  const beatBounce = isPlaying ? Math.round(Math.abs(Math.sin(phase * 3.8)) * -4) : 0
  const ax = Math.floor(width * 0.5 - px * 3)
  const ay = groundY - px * 7 + beatBounce

  const sprite = [
    '..2222..',
    '.211112.',
    '.121121.',
    '.111111.',
    '..2112..',
    '.211112.',
    '..1..1..',
  ]
  for (let r = 0; r < sprite.length; r++) {
    for (let c = 0; c < sprite[r].length; c++) {
      const ch = sprite[r][c]
      if (ch === '.') continue
      ctx.fillStyle = ch === '2' ? accent : ink
      ctx.fillRect(ax + c * px, ay + r * px, px - 1, px - 1)
    }
  }

  // 飘出的小音符
  if (isPlaying) {
    const noteOffset = (phase * 22) % 34
    ctx.fillStyle = accent
    ctx.globalAlpha = Math.max(0, 1 - noteOffset / 34)
    ctx.fillText('♪', ax + px * 8.5, ay - noteOffset)
    ctx.globalAlpha = 1
  }
}
