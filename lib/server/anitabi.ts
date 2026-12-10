import { z } from 'zod'

import type { GamePilgrimagePoint } from '@/types/game'

const pointSchema = z.object({
  id: z.string().trim().min(1),
  cn: z.string().trim().nullish().catch(undefined),
  name: z.string().trim().nullish().catch(undefined),
  ep: z.number().nonnegative().nullish().catch(undefined),
  s: z.number().nonnegative().nullish().catch(undefined),
  geo: z
    .tuple([z.number().min(-90).max(90), z.number().min(-180).max(180)])
    .nullish()
    .catch(undefined),
  image: z.string().nullish().catch(undefined),
  origin: z.string().trim().nullish().catch(undefined),
  originURL: z.string().nullish().catch(undefined),
})

function getWebUrl(value?: string | null) {
  if (!value || !URL.canParse(value)) return undefined
  const url = new URL(value)
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
    return undefined
  }
  return url
}

export async function getAnitabiPoints(
  bangumiId: number,
  signal: AbortSignal,
): Promise<GamePilgrimagePoint[]> {
  const response = await fetch(`https://api.anitabi.cn/bangumi/${bangumiId}/points/detail`, {
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]),
  })
  if (response.status === 404) return []
  if (!response.ok) throw new Error(`Anitabi returned HTTP ${response.status}`)

  const entries = z.array(z.unknown()).parse(await response.json())
  const points = new Map<string, GamePilgrimagePoint>()
  for (const entry of entries) {
    const parsed = pointSchema.safeParse(entry)
    if (!parsed.success) continue

    const point = parsed.data
    const image = getWebUrl(point.image)
    const imageUrl = image?.origin === 'https://image.anitabi.cn' ? image : undefined
    imageUrl?.searchParams.set('plan', 'h360')
    points.set(point.id, {
      id: point.id,
      name: point.cn || point.name || '未命名地标',
      originalName: point.name || undefined,
      translatedName: point.cn || undefined,
      image: imageUrl?.href,
      coordinates: point.geo ?? undefined,
      episode: point.ep ?? undefined,
      timestampSeconds: point.s ?? undefined,
      origin: point.origin || undefined,
      originUrl: getWebUrl(point.originURL)?.href,
    })
  }
  if (entries.length && !points.size) throw new Error('Anitabi returned invalid pilgrimage points')

  return [...points.values()]
}
