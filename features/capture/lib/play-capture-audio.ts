// Decode complete 20 ms blocks. Network chunks can split stereo sample pairs.
export async function playCaptureAudio(
  stream: ReadableStream<Uint8Array>,
  context: AudioContext,
  signal: AbortSignal,
) {
  const reader = stream.getReader()
  const frames = 960
  const bytes = new Uint8Array(frames * 4)
  const samples = new DataView(bytes.buffer)
  let used = 0
  let next = 0
  try {
    while (!signal.aborted) {
      const { value, done } = await reader.read()
      if (done) break
      let offset = 0
      while (offset < value.length) {
        const size = Math.min(bytes.length - used, value.length - offset)
        bytes.set(value.subarray(offset, offset + size), used)
        used += size
        offset += size
        if (used < bytes.length) continue
        used = 0
        const now = context.currentTime
        if (context.state !== 'running' || next > now + 0.22) continue
        const buffer = context.createBuffer(2, frames, 48000)
        const left = buffer.getChannelData(0)
        const right = buffer.getChannelData(1)
        for (let i = 0; i < frames; i++) {
          left[i] = samples.getInt16(i * 4, true) / 32768
          right[i] = samples.getInt16(i * 4 + 2, true) / 32768
        }
        const source = context.createBufferSource()
        source.buffer = buffer
        source.connect(context.destination)
        if (next < now + 0.005) next = now + 0.08
        source.start(next)
        next += buffer.duration
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined)
  }
}
