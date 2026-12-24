import { openGameCaptureApi } from '../capture-api'
import { frameSize, type CaptureSettings } from './capture-settings'
export async function readGameStream(
  key: string,
  signal: AbortSignal,
  onReady: (stream: MediaStream) => void,
  video: HTMLVideoElement,
  settings: CaptureSettings,
) {
  const reader = (await openGameCaptureApi(key, signal, settings)).getReader()
  const screen = key === 'desktop-screen'
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('无法创建游戏画面')
  let started = false
  let chunk: Uint8Array = new Uint8Array()
  async function read(size: number) {
    const data = new Uint8Array(size)
    let offset = 0
    while (offset < size) {
      if (!chunk.length) {
        const result = await reader.read()
        if (result.done) throw new Error('窗口捕获已结束')
        chunk = result.value
      }
      const length = Math.min(size - offset, chunk.length)
      data.set(chunk.subarray(0, length), offset)
      chunk = chunk.subarray(length)
      offset += length
    }
    return data
  }
  try {
    while (!signal.aborted) {
      const header = new DataView((await read(16)).buffer)
      const length = header.getUint32(0, true)
      if (!length && !started && screen) return
      if (!length || length > 32 * 1024 * 1024) throw new Error('无效的游戏画面')
      const bitmap = await createImageBitmap(new Blob([await read(length)], { type: 'image/jpeg' }))
      try {
        if (signal.aborted) return
        const [width, height] = frameSize(bitmap.width, bitmap.height, settings.resolution)
        if (screen) {
          if (!started) {
            const w = header.getUint16(12, true) - 1
            const h = header.getUint16(14, true) - 1
            video.dataset.monitor = JSON.stringify([
              header.getUint32(4, true) / w,
              header.getUint32(8, true) / h,
              (bitmap.width - 1) / w,
              (bitmap.height - 1) / h,
            ])
          }
        } else {
          video.dataset.gameTarget = header.getUint32(4, true) + ':' + header.getUint32(8, true)
          video.dataset.gameTop = String(
            Math.round((header.getUint32(12, true) * height) / bitmap.height),
          )
        }
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width
          canvas.height = height
        }
        ctx.drawImage(bitmap, 0, 0, width, height)
        if (!started) {
          started = true
          onReady(canvas.captureStream(Number(settings.fps)))
        }
      } finally {
        bitmap.close()
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined)
  }
}
