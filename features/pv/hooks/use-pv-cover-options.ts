import { useEffect, useState } from 'react'

import { pvCoverOptions } from '../lib/pv-cover-options'

type Option = { src: string; width: number; height: number }

export function usePvCoverOptions(url: string, original?: string) {
  const [options, setOptions] = useState<Option[] | null>(null)
  useEffect(() => {
    let active = true
    const sources = pvCoverOptions(url, original)
    const tasks = sources.map(
      (src) =>
        new Promise<Option | null>((resolve) => {
          const image = new Image()
          image.referrerPolicy = 'no-referrer'
          const timer = setTimeout(() => resolve(null), 10000)
          image.onload = () => {
            clearTimeout(timer)
            const { naturalWidth: width, naturalHeight: height } = image
            // YouTube 缺图时可能返回 120×90 占位图。
            resolve(
              width > 0 &&
                height > 0 &&
                !(width === 120 && height === 90 && !src.endsWith('/default.jpg'))
                ? { src, width, height }
                : null,
            )
          }
          image.onerror = () => {
            clearTimeout(timer)
            resolve(null)
          }
          image.src = src
        }),
    )
    void Promise.all(tasks).then((results) => {
      if (!active) return
      const [first] = results
      const unique = new Map<string, Option>()
      for (const option of results) {
        if (!option) continue
        if (first && first.src.includes('hdslb.com') && option.width > first.width) continue
        const key = option.width + 'x' + option.height
        if (!unique.has(key)) unique.set(key, option)
      }
      setOptions([...unique.values()].sort((a, b) => b.width - a.width))
    })
    return () => {
      active = false
    }
  }, [url, original])
  return options
}
