import { loadCover } from './load-cover'

import type { useGameTiers } from '../hooks/use-game-tiers'

export type TierRows = ReturnType<typeof useGameTiers>['rows']
export type Background = '白色' | '黑色'

export const ratios = ['自动', '1:1', '4:3', '16:9', '3:4', '9:16', '自定义'] as const
export type Ratio = (typeof ratios)[number]

function layout(rows: TierRows, ratio: string, gap: number) {
  const [w, h] = ratio.split(':').map(Number)
  const max = Math.max(1, ...rows.map((row) => row.games.length))
  function measure(columns: number) {
    const heights = rows.map(
      (row) => Math.max(1, Math.ceil(row.games.length / columns)) * (240 + gap) + 24 - gap,
    )
    const height = heights.reduce((sum, n) => sum + n + 12, 12)
    return { columns, heights, height, width: 228 - gap + columns * (180 + gap) }
  }
  if (ratio === '自动') return measure(Math.min(10, Math.max(5, max)))
  // 找到可在目标比例内容纳所有卡片的最少列数，避免裁切末行。
  let low = 1,
    high = max
  while (low < high) {
    const mid = Math.floor((low + high) / 2)
    const size = measure(mid)
    if (size.width * h >= size.height * w) high = mid
    else low = mid + 1
  }
  const size = measure(low)
  const unit = Math.ceil(Math.max(size.width / w, size.height / h))
  const extra = (unit * h - size.height) / rows.length
  return { ...size, width: unit * w, height: unit * h, heights: size.heights.map((n) => n + extra) }
}

export async function renderTiers(
  rows: TierRows,
  background: Background,
  ratio: string,
  gap: number,
  radius: number,
  signal: AbortSignal,
) {
  const { columns, heights, width, height } = layout(rows, ratio, gap)
  const canvas = document.createElement('canvas')
  if (ratio === '自动') {
    const factor = Math.min(1, 16000 / height, Math.sqrt(16000000 / (width * height)))
    canvas.width = Math.ceil(width * factor)
    canvas.height = Math.ceil(height * factor)
  } else {
    const [w, h] = ratio.split(':').map(Number)
    const unit = Math.min(
      Math.floor(16000 / Math.max(w, h)),
      width / w,
      Math.floor(Math.sqrt(16000000 / (w * h))),
    )
    canvas.width = w * unit
    canvas.height = h * unit
  }
  const scale = canvas.width / width
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error()
  ctx.fillStyle = background === '白色' ? '#fff' : '#000'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.scale(scale, scale)
  const font = getComputedStyle(document.body).fontFamily
  await document.fonts.ready
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  let top = 12
  const jobs: Array<() => Promise<void>> = []
  for (const [i, row] of rows.entries()) {
    const h = heights[i]
    ctx.fillStyle = row.color
    ctx.fillRect(12, top, 180, h)
    ctx.fillStyle = '#111'
    ctx.font = 'bold 40px ' + font
    ctx.fillText(row.name, 102, top + h / 2 - 16, 164)
    ctx.font = '26px ' + font
    ctx.fillText(String(row.games.length), 102, top + h / 2 + 32)
    ctx.fillStyle = background === '白色' ? '#dedede' : '#333'
    ctx.fillRect(192, top, width - 204, 1)
    ctx.fillRect(192, top + h - 1, width - 204, 1)
    row.games.forEach((game, index) => {
      const x = 204 + (index % columns) * (180 + gap)
      const y =
        top +
        (h - Math.ceil(row.games.length / columns) * (240 + gap)) / 2 +
        gap / 2 +
        Math.floor(index / columns) * (240 + gap)
      jobs.push(async () => {
        const image = await loadCover(game.cover)
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(x, y, 180, 240, radius)
        ctx.clip()
        ctx.fillStyle = '#30333e'
        ctx.fillRect(x, y, 180, 240)
        if (image) {
          const ratio = Math.max(180 / image.naturalWidth, 240 / image.naturalHeight)
          const w = image.naturalWidth * ratio,
            h = image.naturalHeight * ratio
          ctx.drawImage(image, x + (180 - w) / 2, y + (240 - h) / 2, w, h)
        }
        ctx.font = '600 21px ' + font
        const lines = ['']
        for (const char of game.title) {
          const last = lines.length - 1
          if (ctx.measureText(lines[last] + char).width <= 164) lines[last] += char
          else if (last === 0) lines.push(char)
          else {
            lines[last] = Array.from(lines[last]).slice(0, -1).join('') + '…'
            break
          }
        }
        ctx.fillStyle = 'rgba(0,0,0,.76)'
        ctx.fillRect(x, y + 224 - lines.length * 27, 180, 16 + lines.length * 27)
        ctx.fillStyle = '#fff'
        lines.forEach((line, i) =>
          ctx.fillText(line, x + 90, y + 218 - (lines.length - i - 1) * 27, 164),
        )
        ctx.restore()
      })
    })
    top += h + 12
  }
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      let job
      while (!signal.aborted && (job = jobs.pop())) await job()
    }),
  )
  signal.throwIfAborted()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error()
  return { blob, width: canvas.width, height: canvas.height }
}
