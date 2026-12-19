import { useEffect, useState } from 'react'

import { renderTiers, type Background, type Ratio, type TierRows } from '../lib/export-tiers'

export function useTierExport(rows: TierRows) {
  const [open, setOpen] = useState(false)
  const [background, setBackground] = useState<Background>('白色')
  const [ratio, setRatio] = useState<Ratio>('自动')
  const [gap, setGap] = useState(12)
  const [radius, setRadius] = useState(10)
  const [customWidth, setCustomWidth] = useState('16')
  const [customHeight, setCustomHeight] = useState('9')
  const w = Number(customWidth),
    h = Number(customHeight)
  const valid =
    ratio !== '自定义' ||
    ([w, h].every((n) => Number.isInteger(n) && n > 0 && n <= 3999) && Math.max(w / h, h / w) <= 16)
  let a = valid ? w : 1,
    b = valid ? h : 1
  if (ratio === '自定义' && valid)
    while (b) {
      const rest = a % b
      a = b
      b = rest
    }
  const aspect = ratio === '自定义' && valid ? w / a + ':' + h / a : ratio
  const [retry, setRetry] = useState(0)
  const [result, setResult] = useState<{
    rows: TierRows
    aspect: string
    gap: number
    radius: number
    background: Background
    retry: number
    url: string
    width: number
    height: number
  }>()
  useEffect(() => {
    if (!open || !valid) return
    const controller = new AbortController()
    const options = { rows, aspect, gap, radius, background, retry }
    const timer = setTimeout(() => {
      renderTiers(rows, background, aspect, gap, radius, controller.signal)
        .then(({ blob, width, height }) => {
          if (controller.signal.aborted) return
          const url = URL.createObjectURL(blob)
          setResult({ ...options, url, width, height })
        })
        .catch(() => {
          if (!controller.signal.aborted) setResult({ ...options, url: '', width: 0, height: 0 })
        })
    }, 300)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [open, rows, background, aspect, gap, radius, valid, retry])
  // 保留上一张预览，直到新图替换它或面板关闭。
  useEffect(() => {
    const url = result?.url
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [result?.url])
  const preview =
    result?.rows === rows &&
    valid &&
    result.aspect === aspect &&
    result.gap === gap &&
    result.radius === radius &&
    result.background === background &&
    result.retry === retry
      ? result
      : undefined
  function changeOpen(value: boolean) {
    setOpen(value)
    if (!value) setResult(undefined)
  }
  return {
    open,
    changeOpen,
    background,
    setBackground,
    ratio,
    setRatio,
    gap,
    setGap,
    radius,
    setRadius,
    customWidth,
    setCustomWidth,
    customHeight,
    setCustomHeight,
    valid,
    preview: preview ?? (result?.url ? result : undefined),
    downloadUrl: preview?.url,
    reload: () => setRetry((n) => n + 1),
  }
}
