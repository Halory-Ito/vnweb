import { useAtom } from 'jotai'
import { atomWithStorage } from 'jotai/utils'
import { useState } from 'react'

import { imageFilterFields, isVisibleFilter, type FilterKey } from '@/lib/image-filter-options'

import type { GameImageSource, GameImageType } from '@/lib/game-image-sources'
import type { GameImageFilters } from '@/types'

type Draft = Record<string, string>
const preferences = atomWithStorage<Record<string, Draft>>('game-image-filters-v1', {})
export function useImageFilters(source: GameImageSource | '', type: GameImageType) {
  const [saved, setSaved] = useAtom(preferences)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Draft>({})
  const key = source === 'steamgriddb' ? source + '-' + type : source
  const fields = imageFilterFields(source, type)
  const entries = Object.entries(fields) as [FilterKey, Record<string, string>][]
  function serialize(values: Draft) {
    const result: GameImageFilters = {}
    let count = 0
    for (const [field, options] of entries) {
      const value = values[field]
      if (
        !value ||
        !isVisibleFilter(field, values) ||
        (field !== 'since' && !Object.hasOwn(options, value))
      )
        continue
      if (field === 'resolution') {
        const custom = value === 'custom'
        const [w, h] = custom
          ? [Number(values.width), Number(values.height)]
          : value.split('x').map(Number)
        const portrait =
          !custom && source !== 'steamgriddb' && ['portrait', '9:16', '3:4'].includes(values.ratio)
        result.width = portrait
          ? h
          : !custom && values.ratio === '1:1' && source !== 'steamgriddb'
            ? h
            : w
        result.height = portrait ? w : h
      } else if (field === 'score') result.score = Number(value)
      else result[field] = value
      count++
    }
    return { count, value: count ? result : undefined }
  }
  const { count, value } = serialize(saved[key] ?? {})
  return {
    open,
    changeOpen: (next: boolean) => {
      if (next) setDraft(saved[key] ?? {})
      setOpen(next)
    },
    draft,
    count,
    applied: value,
    fields: entries.filter(([name]) => isVisibleFilter(name, draft)),
    update: (name: string, value: string) =>
      setDraft((current) => ({ ...current, [name]: value === 'any' ? '' : value })),
    reset: () => setDraft({}),
    apply: () => {
      setSaved((prev) => ({ ...prev, [key]: draft }))
      setOpen(false)
      return serialize(draft).value
    },
  }
}
