import { imageSize } from 'image-size'

import type { GameImageFilters, GameSearchImageItem } from '@/types/game'

const sizes = new Map<string, Promise<{ width: number; height: number } | null>>()
const hosts = [
  'bangumi.tv',
  'bgm.tv',
  'steamstatic.com',
  'steamcdn-a.akamaihd.net',
  'steamusercontent.com',
  'steamcontent.com',
  'rawg.io',
  'giantbomb.com',
  'gamespot.com',
  'thegamesdb.net',
  'igdb.com',
  'vndb.org',
]
async function probe(url: string) {
  const target = new URL(url)
  if (
    target.protocol !== 'https:' ||
    target.port ||
    !hosts.some((h) => target.hostname === h || target.hostname.endsWith('.' + h))
  )
    return null
  const response = await fetch(target, {
    headers: { Range: 'bytes=0-65535' },
    redirect: 'error',
    signal: AbortSignal.timeout(4000),
    cache: 'no-store',
  })
  const reader = response.body?.getReader()
  if (!reader) return null
  try {
    if (!response.ok) return null
    const bytes = new Uint8Array(65536)
    let length = 0
    while (length < bytes.length) {
      const { done, value } = await reader.read()
      if (done) break
      const block = value.subarray(0, bytes.length - length)
      bytes.set(block, length)
      length += block.length
      try {
        const { width, height } = imageSize(bytes.subarray(0, length))
        if (width && height) return { width, height }
      } catch {
        continue
      }
    }
    return null
  } finally {
    await reader.cancel()
  }
}

async function measure(item: GameSearchImageItem) {
  if (item.width && item.height) return item
  let lookup = sizes.get(item.url)
  if (!lookup) {
    lookup = probe(item.url).catch(() => null)
    if (sizes.size >= 512) sizes.delete(sizes.keys().next().value!)
    sizes.set(item.url, lookup)
  }
  const dims = await lookup
  if (!dims) sizes.delete(item.url)
  return dims ? { ...item, ...dims } : item
}
export async function filterLocalImages(items: GameSearchImageItem[], f: GameImageFilters) {
  if (!f.width && !f.height && !f.ratio && !f.order) return items
  const result: GameSearchImageItem[] = []
  for (let i = 0; i < items.length; i += 6) {
    const group = await Promise.all(items.slice(i, i + 6).map(measure))
    for (const item of group) {
      const { width: w, height: h } = item
      if (w < (f.width ?? 0) || h < (f.height ?? 0)) continue
      if (f.ratio) {
        if (!w || !h) continue
        if (f.ratio === 'landscape') {
          if (w <= h) continue
        } else if (f.ratio === 'portrait') {
          if (w >= h) continue
        } else {
          const [x, y] = f.ratio.split(':').map(Number)
          if (Math.abs((w * y) / (h * x) - 1) > 0.025) continue
        }
      }
      result.push(item)
    }
  }
  if (f.order === 'mpixels') result.sort((a, b) => b.width * b.height - a.width * a.height)
  return result
}
