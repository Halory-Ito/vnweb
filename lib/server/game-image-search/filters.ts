import { z } from 'zod'

import { imageFilterFields } from '@/lib/image-filter-options'

import type { GameImageSource, GameImageType } from '@/lib/game-image-sources'
import type { GameImageFilters } from '@/types/game'

export function parseImageFilters(
  source: GameImageSource,
  type: GameImageType,
  input: unknown,
): GameImageFilters | null | undefined {
  if (input === undefined) return undefined
  const fields = imageFilterFields(source, type)
  const schema: Record<string, z.ZodType> = {}
  for (const [key, options] of Object.entries(fields)) {
    if (key === 'resolution') {
      schema.width = schema.height = z.number().int().min(1).max(100000).optional()
    } else if (key === 'since') schema[key] = z.iso.date().optional()
    else if (key === 'score') schema[key] = z.number().int().positive().max(100000).optional()
    else schema[key] = z.enum(Object.keys(options)).optional()
  }
  if (source === 'wallhaven')
    schema.seed = z
      .string()
      .regex(/^[a-zA-Z0-9]{6}$/)
      .optional()
  const result = z.strictObject(schema).safeParse(input)
  return result.success ? (result.data as GameImageFilters) : null
}
export function imageTags(source: GameImageSource, f: GameImageFilters = {}) {
  const { width, height, score, order, ratio, favorites, since, maxMB } = f
  const dapi = source === 'gelbooru' || source === 'safebooru'
  const minimum = (value: number) => (dapi ? '>=' + value : value + '..')
  const aspect = ratio === 'landscape' ? '>1:1' : ratio === 'portrait' ? '<1:1' : ratio
  return [
    width && 'width:' + minimum(width),
    height && 'height:' + minimum(height),
    aspect && 'ratio:' + aspect,
    score && 'score:' + minimum(score),
    favorites && 'favcount:' + favorites + '..',
    since && 'date:' + since + '..',
    maxMB && 'filesize:..' + maxMB + 'MB',
    order && (dapi ? 'sort:updated:desc' : 'order:' + order),
  ]
    .filter(Boolean)
    .join(' ')
}
export function wallhavenParams(q: string, f: GameImageFilters = {}) {
  const size = f.width && f.height ? f.width + 'x' + f.height : undefined
  const ratio = f.ratio?.replace(':', 'x')
  return {
    q: f.format ? q + ' type:' + f.format : q,
    categories: f.category ?? '111',
    sorting: f.order ?? 'relevance',
    topRange: f.order === 'toplist' ? f.range : undefined,
    seed: f.order === 'random' ? f.seed : undefined,
    colors: f.color,
    ratios: ratio,
    atleast: f.exact ? undefined : size,
    resolutions: f.exact ? size : undefined,
  }
}
