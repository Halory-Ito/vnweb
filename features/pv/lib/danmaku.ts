export type Danmaku = { time: number; text: string; color: string }
export const defaults = { opacity: 85, size: 22, speed: 100, area: 50 }
export type DisplayOptions = typeof defaults

export function parseDanmaku(raw: string) {
  const items: Danmaku[] = []
  function add(time: number, text: string, color = '#fff') {
    if (Number.isFinite(time) && time >= 0 && text?.trim())
      items.push({ time, text: text.trim().slice(0, 160), color })
  }
  if (raw.trimStart().startsWith('<')) {
    const doc = new DOMParser().parseFromString(raw, 'application/xml')
    if (doc.querySelector('parsererror')) throw new Error('弹幕格式错误')
    for (const node of doc.querySelectorAll('d[p]')) {
      const [time, mode, , rgb] = node.getAttribute('p')!.split(',')
      if (Number(mode) > 6) continue
      add(
        Number(time),
        node.textContent ?? '',
        '#' + (Number(rgb) & 0xffffff).toString(16).padStart(6, '0'),
      )
    }
  } else {
    for (const line of raw.split('\n')) {
      if (!line.trim()) continue
      const replay = JSON.parse(line)?.replayChatItemAction
      for (const action of replay?.actions ?? []) {
        const runs = action.addChatItemAction?.item?.liveChatTextMessageRenderer?.message?.runs
        if (Array.isArray(runs))
          add(Number(replay.videoOffsetTimeMsec) / 1000, runs.map((r) => r.text).join(''))
      }
    }
  }
  return items.sort((a, b) => a.time - b.time)
}
