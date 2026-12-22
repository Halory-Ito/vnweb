import type { VisualizerCanvasState } from './visualizer-canvas-types'

/** 流体几何背景（对应 folia common 背景） */
export function drawCommonBgCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  palette: [string, string, string, string],
) {
  ctx.clearRect(0, 0, width, height)
  for (let i = 0; i < 4; i++) {
    const cx = width * (0.22 + i * 0.2 + Math.sin(phase * 0.16 + i * 1.4) * 0.1)
    const cy = height * (0.3 + (i % 2) * 0.36 + Math.cos(phase * 0.14 + i) * 0.1)
    const r = Math.max(width, height) * 0.34
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    grad.addColorStop(0, `${palette[i % 4]}36`)
    grad.addColorStop(1, 'transparent')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // 漂浮几何图形（圆/方/三角/十字）
  for (let i = 0; i < 12; i++) {
    const x = ((i * 193 + phase * (10 + (i % 4) * 4)) % (width + 120)) - 60
    const y = height * (0.14 + ((i * 37) % 72) / 100) + Math.sin(phase * 0.5 + i) * 18
    const size = 14 + (i % 4) * 10
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(phase * (i % 2 === 0 ? 0.25 : -0.22) + i)
    ctx.strokeStyle = `${palette[i % 4]}38`
    ctx.lineWidth = 1.4
    const shape = i % 4
    if (shape === 0) {
      ctx.beginPath()
      ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2)
      ctx.stroke()
    } else if (shape === 1) {
      ctx.strokeRect(-size * 0.45, -size * 0.45, size * 0.9, size * 0.9)
    } else if (shape === 2) {
      ctx.beginPath()
      ctx.moveTo(0, -size * 0.55)
      ctx.lineTo(size * 0.5, size * 0.45)
      ctx.lineTo(-size * 0.5, size * 0.45)
      ctx.closePath()
      ctx.stroke()
    } else {
      ctx.beginPath()
      ctx.moveTo(-size * 0.45, 0)
      ctx.lineTo(size * 0.45, 0)
      ctx.moveTo(0, -size * 0.45)
      ctx.lineTo(0, size * 0.45)
      ctx.stroke()
    }
    ctx.restore()
  }
}

/** 隐现双层背景（像素抖动 + 流体光晕，对应 folia latent 背景） */
export function drawLatentBgCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  palette: [string, string, string, string],
  isPlaying: boolean,
) {
  ctx.clearRect(0, 0, width, height)
  for (let i = 0; i < 3; i++) {
    const cx = width * (0.28 + i * 0.22 + Math.cos(phase * 0.2 + i * 2) * 0.14)
    const cy = height * (0.42 + Math.sin(phase * 0.24 + i * 1.5) * 0.22)
    const r = Math.max(width, height) * 0.36
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    grad.addColorStop(0, `${palette[i % 4]}38`)
    grad.addColorStop(1, 'transparent')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // 像素矩阵脉动层
  const cell = 28
  const cols = Math.ceil(width / cell)
  const rows = Math.ceil(height / cell)
  const amp = isPlaying ? 1 : 0.35
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wave = Math.sin(c * 0.35 + phase * 1.4) * Math.cos(r * 0.35 - phase * 1.1) * 0.5 + 0.5
      if (wave > 0.62) {
        const size = (wave - 0.55) * 8 * amp
        ctx.fillStyle = `${palette[(c + r) % 4]}2e`
        ctx.fillRect(c * cell + (cell - size) * 0.5, r * cell + (cell - size) * 0.5, size, size)
      }
    }
  }
}

/** 星空背景（对应 folia sora 背景） */
export function drawSoraBgCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  state: VisualizerCanvasState,
  palette: [string, string, string, string],
  isPlaying: boolean,
) {
  ctx.clearRect(0, 0, width, height)
  const speedScale = isPlaying ? 1 : 0.2
  for (const star of state.stars) {
    star.x = (star.x + star.speed * speedScale) % width
    const y = star.y + Math.sin(phase * 0.35 + star.blink) * 3
    const alpha = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(phase * 1.6 + star.blink))
    ctx.globalAlpha = alpha
    ctx.fillStyle = star.accent ? palette[3] : palette[0]
    ctx.beginPath()
    ctx.arc(star.x, y, star.size, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

/** 漫游纸感背景（半调网点与细密纸纹，对应 folia nomand 背景） */
export function drawNomandBgCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  palette: [string, string, string, string],
) {
  ctx.clearRect(0, 0, width, height)
  const spacing = 18
  for (let y = spacing / 2; y < height; y += spacing) {
    for (let x = spacing / 2; x < width; x += spacing) {
      const wave = 0.5 + 0.5 * Math.sin(x * 0.008 + y * 0.006 + phase * 0.55)
      const r = 0.7 + wave * 1.6
      ctx.fillStyle = `${palette[Math.floor(wave * 3.99) % 4]}24`
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}
