/** 确定性伪随机工具，避免每次渲染随机跳动 */
export function hashString(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function seededUnit(seed: number, salt = 0): number {
  let x = (seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0
  return ((x ^ (x >>> 16)) >>> 0) / 4294967295
}

const CJK_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/

/** 将歌词行切分为词/字展示单元，兼顾中日韩与拉丁词组 */
export function splitDisplayTokens(text: string): string[] {
  const trimmed = text.trim()
  if (!trimmed) return []

  if (CJK_RE.test(trimmed)) {
    const chars = Array.from(trimmed)
    const tokens: string[] = []
    let latinBuf = ''
    for (const ch of chars) {
      if (/[A-Za-z0-9'-]/.test(ch)) {
        latinBuf += ch
      } else {
        if (latinBuf) {
          tokens.push(latinBuf)
          latinBuf = ''
        }
        if (ch.trim()) {
          tokens.push(ch)
        }
      }
    }
    if (latinBuf) tokens.push(latinBuf)
    return tokens
  }

  return trimmed.split(/\s+/).filter(Boolean)
}

export type TiltSegment = {
  text: string
  isTilt: boolean
  align: 'left' | 'center' | 'right'
}

/** 倾诉模式：将长句按自然断点拆成 1-3 段，交替水平与倾斜强调 */
export function splitTiltSegments(text: string, seed: number): TiltSegment[] {
  const trimmed = text.trim()
  if (!trimmed) return []

  const punctParts = trimmed
    .split(/(?<=[，。！？、,.!?；;—…])\s*|\s{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)

  let rawSegments: string[]
  if (punctParts.length >= 2) {
    rawSegments = punctParts.slice(0, 3)
  } else {
    const tokens = splitDisplayTokens(trimmed)
    if (tokens.length <= 6) {
      rawSegments = [trimmed]
    } else {
      const joiner = CJK_RE.test(trimmed) ? '' : ' '
      const targetLines = tokens.length >= 14 ? 3 : 2
      const chunkSize = Math.ceil(tokens.length / targetLines)
      rawSegments = []
      for (let i = 0; i < targetLines; i++) {
        const slice = tokens.slice(i * chunkSize, (i + 1) * chunkSize)
        if (slice.length > 0) rawSegments.push(slice.join(joiner))
      }
    }
  }

  const startTilted = seededUnit(seed, 3) > 0.45
  const aligns: Array<'left' | 'center' | 'right'> = ['left', 'center', 'right']
  return rawSegments.map((seg, idx) => ({
    text: seg,
    isTilt: rawSegments.length === 1 ? startTilted : idx % 2 === (startTilted ? 0 : 1),
    align:
      rawSegments.length === 1 ? 'center' : aligns[(idx + Math.floor(seededUnit(seed, 7) * 3)) % 3],
  }))
}

/** 提取一句歌词中最具视觉代表性的主词，用于商籁/凝彩背景镂空装饰 */
export function extractHeroWord(text: string): string {
  const trimmed = text.trim()
  if (!trimmed) return ''
  if (CJK_RE.test(trimmed)) {
    const clean = trimmed.replace(/[，。！？、,.!?；;「」『』（）()\s]/g, '')
    return clean.slice(0, Math.min(4, clean.length)) || trimmed.slice(0, 3)
  }
  const words = trimmed.split(/\s+/).filter((w) => w.length > 1)
  words.sort((a, b) => b.length - a.length)
  return (words[0] ?? trimmed).replace(/[^A-Za-z0-9'-]/g, '').toUpperCase() || trimmed.slice(0, 6)
}
