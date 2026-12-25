import type { OstAudioCover, OstAudioTags } from './ost-audio-tags'

function syncSafeSize(size: number) {
  return Buffer.from([(size >> 21) & 0x7f, (size >> 14) & 0x7f, (size >> 7) & 0x7f, size & 0x7f])
}

function readSyncSafe(buffer: Buffer, offset: number) {
  return (
    ((buffer[offset] & 0x7f) << 21) |
    ((buffer[offset + 1] & 0x7f) << 14) |
    ((buffer[offset + 2] & 0x7f) << 7) |
    (buffer[offset + 3] & 0x7f)
  )
}

function utf16Payload(text: string) {
  return Buffer.concat([
    Buffer.from([0x01]),
    Buffer.from('\uFEFF' + text, 'utf16le'),
    Buffer.from([0x00, 0x00]),
  ])
}

function id3Frame(id: string, payload: Buffer) {
  const header = Buffer.alloc(10)
  header.write(id, 0, 4, 'ascii')
  header.writeUInt32BE(payload.length, 4)
  return Buffer.concat([header, payload])
}

function textFrame(id: string, text: string) {
  return text.trim() ? id3Frame(id, utf16Payload(text.trim())) : null
}

function lyricsFrame(lyrics: string) {
  const payload = Buffer.concat([
    Buffer.from([0x01]),
    Buffer.from('und', 'ascii'),
    Buffer.from('\uFEFF', 'utf16le'),
    Buffer.from([0x00, 0x00]),
    Buffer.from('\uFEFF' + lyrics, 'utf16le'),
    Buffer.from([0x00, 0x00]),
  ])
  return id3Frame('USLT', payload)
}

function coverFrame(cover: OstAudioCover) {
  const payload = Buffer.concat([
    Buffer.from([0x01]),
    Buffer.from(cover.mime + '\0', 'ascii'),
    Buffer.from([0x03]),
    Buffer.from('\uFEFF', 'utf16le'),
    Buffer.from([0x00, 0x00]),
    cover.data,
  ])
  return id3Frame('APIC', payload)
}

export function stripMp3Tags(buffer: Buffer) {
  let start = 0
  if (buffer.length >= 10 && buffer.toString('ascii', 0, 3) === 'ID3') {
    const footer = buffer[5] & 0x10 ? 10 : 0
    start = Math.min(buffer.length, 10 + readSyncSafe(buffer, 6) + footer)
  }
  let end = buffer.length
  if (end - start >= 128 && buffer.toString('ascii', end - 128, end - 125) === 'TAG') {
    end -= 128
  }
  return buffer.subarray(start, end)
}

export function writeMp3Tags(audio: Buffer, tags: OstAudioTags) {
  const frames = [
    textFrame('TIT2', tags.title),
    textFrame('TPE1', tags.artist),
    textFrame('TALB', tags.album),
    textFrame('TRCK', tags.track),
    tags.lyrics.trim() ? lyricsFrame(tags.lyrics.trim()) : null,
    tags.cover ? coverFrame(tags.cover) : null,
  ].filter((frame) => frame !== null)

  if (frames.length === 0) return audio
  const body = Buffer.concat(frames)
  const header = Buffer.concat([
    Buffer.from('ID3', 'ascii'),
    Buffer.from([0x03, 0x00, 0x00]),
    syncSafeSize(body.length),
  ])
  return Buffer.concat([header, body, audio])
}
