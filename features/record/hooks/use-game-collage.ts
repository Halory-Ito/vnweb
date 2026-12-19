import { useCallback, useEffect, useRef, useState } from 'react'

import { loadCover } from '../lib/load-cover'

import type { GameCardListItem } from '@/types'

export type Tile = GameCardListItem & { caption: string }

export function useGameCollage(games: Tile[]) {
  const [{ order, active }, setState] = useState(() => ({
    order: games.map((_, i) => i),
    active: null as number | null,
  }))
  const swap = useCallback((index: number) => {
    setState(({ order, active }) => {
      if (active === null) return { order, active: index }
      const next = [...order]
      next[index] = order[active]
      next[active] = order[index]
      return { order: next, active: null }
    })
  }, [])
  return { order, active, swap }
}

export function useTileCanvas(game: Tile, width: number, height: number, font: number) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [cover, setCover] = useState<HTMLImageElement | null>()
  useEffect(() => {
    let cancelled = false
    void loadCover(game.cover).then((image) => {
      if (!cancelled) setCover(image)
    })
    return () => {
      cancelled = true
    }
  }, [game.cover])
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx || cover === undefined) return
    ctx.fillStyle = '#30333e'
    ctx.fillRect(0, 0, width, height)
    if (cover) {
      const scale = Math.max(width / cover.naturalWidth, height / cover.naturalHeight)
      const w = cover.naturalWidth * scale
      const h = cover.naturalHeight * scale
      ctx.drawImage(cover, (width - w) / 2, (height - h) / 2, w, h)
    }
    if (game.caption) {
      const bar = Math.round(font * 1.8)
      ctx.fillStyle = 'rgba(0,0,0,.68)'
      ctx.fillRect(0, height - bar, width, bar)
      ctx.font = '600 ' + font + 'px ' + getComputedStyle(document.body).fontFamily
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = 'white'
      ctx.fillText(game.caption, width / 2, height - bar / 2, width - 24)
    }
    ref.current!.dataset.ready = 'true'
  }, [cover, game.caption, width, height, font])
  return ref
}

export function useCollageExport() {
  const grid = useRef<HTMLDivElement>(null)
  const [ratio, setRatio] = useState('1:1')
  const [gap, setGap] = useState(12)
  const [font, setFont] = useState(26)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [x, y] = ratio.split(':').map(Number)
  const width = 1536
  const height = Math.round((width * y) / x)
  const tileWidth = Math.round((width - gap * 4) / 3)
  const tileHeight = Math.round((height - gap * 4) / 3)
  async function save() {
    const tiles = grid.current?.querySelectorAll('canvas[data-ready="true"]')
    if (tiles?.length !== 9) return setError('封面正在加载，请稍后重试')
    setError('')
    setBusy(true)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error()
      ctx.fillStyle = '#faf8f4'
      ctx.fillRect(0, 0, width, height)
      tiles.forEach((tile, i) => {
        const col = i % 3,
          row = Math.floor(i / 3)
        const dx = gap + Math.round((col * (width - gap)) / 3)
        const dy = gap + Math.round((row * (height - gap)) / 3)
        ctx.drawImage(
          tile as HTMLCanvasElement,
          dx,
          dy,
          Math.round(((col + 1) * (width - gap)) / 3) - dx,
          Math.round(((row + 1) * (height - gap)) / 3) - dy,
        )
      })
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve))
      if (!blob) throw new Error()
      const link = document.createElement('a')
      link.download = '游戏九宫格.png'
      link.href = URL.createObjectURL(blob)
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      link.click()
    } catch {
      setError('导出失败，请重试')
    } finally {
      setBusy(false)
    }
  }
  return {
    grid,
    ratio,
    setRatio,
    gap,
    setGap,
    font,
    setFont,
    width,
    height,
    tileWidth,
    tileHeight,
    busy,
    error,
    save,
  }
}
