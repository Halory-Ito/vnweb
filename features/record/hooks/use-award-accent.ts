'use client'

import { useQuery } from '@tanstack/react-query'

const DEFAULT_ACCENT = '235, 178, 86'

function sampleDominantRgb(src: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const size = 24
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(DEFAULT_ACCENT)
          return
        }
        ctx.drawImage(img, 0, 0, size, size)
        const { data } = ctx.getImageData(0, 0, size, size)
        let rSum = 0
        let gSum = 0
        let bSum = 0
        let weightSum = 0

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3]
          if (a < 180) continue
          const r = data[i]
          const g = data[i + 1]
          const b = data[i + 2]
          const max = Math.max(r, g, b)
          const min = Math.min(r, g, b)
          const lum = (max + min) / 510
          if (lum < 0.14 || lum > 0.88) continue
          const sat = max === 0 ? 0 : (max - min) / max
          const weight = 0.25 + sat * 1.6
          rSum += r * weight
          gSum += g * weight
          bSum += b * weight
          weightSum += weight
        }

        if (weightSum < 1) {
          resolve(DEFAULT_ACCENT)
          return
        }

        let r = rSum / weightSum
        let g = gSum / weightSum
        let b = bSum / weightSum
        // Blend slightly toward warm midnight-safe saturation so gold text stays crisp.
        const maxC = Math.max(r, g, b, 1)
        const target = Math.min(220, Math.max(120, maxC))
        const scale = target / maxC
        r = Math.round(r * scale * 0.82 + 235 * 0.18)
        g = Math.round(g * scale * 0.82 + 178 * 0.18)
        b = Math.round(b * scale * 0.82 + 86 * 0.18)
        resolve(`${r}, ${g}, ${b}`)
      } catch {
        resolve(DEFAULT_ACCENT)
      }
    }
    img.onerror = () => resolve(DEFAULT_ACCENT)
    img.src = src
  })
}

export function useAwardAccent(src: string) {
  const { data } = useQuery({
    queryKey: ['award-accent', src],
    enabled: Boolean(src),
    staleTime: Infinity,
    queryFn: () => sampleDominantRgb(src),
  })
  return data ?? DEFAULT_ACCENT
}
