export const choices = {
  mode: { game: '游戏窗口', window: '指定窗口', screen: '整个屏幕' },
  resolution: { original: '原始', hd: '720P', full: '1080P', qhd: '2K', uhd: '4K' },
  fps: { 10: '10 FPS', 15: '15 FPS', 24: '24 FPS', 30: '30 FPS', 60: '60 FPS' },
  quality: { fast: '流畅', balanced: '均衡', high: '高清', original: '原画' },
  cursor: { auto: '自动', always: '显示', never: '隐藏' },
  title: { show: '显示', hide: '隐藏' },
  alignment: { window: '窗口', desktop: '桌面' },
  audio: { off: '关闭', system: '系统声音' },
  share: { manual: '手动开启', auto: '自动开启' },
  mouse: { on: '允许', off: '禁止' },
} as const

export type CaptureSettings = {
  [K in keyof typeof choices]: `${keyof (typeof choices)[K] & (string | number)}`
}
export const defaults: CaptureSettings = {
  mode: 'game',
  resolution: 'original',
  fps: '15',
  quality: 'high',
  cursor: 'auto',
  title: 'show',
  alignment: 'window',
  audio: 'off',
  share: 'manual',
  mouse: 'on',
}
export function readSettings(raw: string | null): CaptureSettings {
  const value: unknown = JSON.parse(raw ?? 'null')
  const result = { ...defaults }
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if (
        Object.hasOwn(choices, key) &&
        typeof item === 'string' &&
        Object.hasOwn(choices[key as keyof CaptureSettings], item)
      )
        Object.assign(result, { [key]: item })
    }
  }
  // The former Magpie preset always suppressed the system cursor.
  if (value && typeof value === 'object' && 'mode' in value && value.mode === 'magpie')
    return { ...result, mode: 'screen', cursor: 'never' }
  return result
}
export function effectiveSettings(value: CaptureSettings): CaptureSettings {
  return value.mode === 'screen' ? { ...value, alignment: 'desktop', title: 'show' } : value
}
export const qualityPercent = { fast: 55, balanced: 75, high: 90, original: 100 }
export function frameSize(w: number, h: number, resolution: CaptureSettings['resolution']) {
  const limit = { original: Infinity, hd: 720, full: 1080, qhd: 1440, uhd: 2160 }[resolution]
  const scale = Math.min(1, limit / Math.min(w, h), (limit * 16) / 9 / Math.max(w, h))
  return [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))] as const
}
