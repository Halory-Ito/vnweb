import { imageSize } from 'image-size'

import type { OstAudioCover, OstAudioTags } from './ost-audio-tags'

type FlacBlock = { type: number; data: Buffer }

function readFlacBlocks(buffer: Buffer): { blocks: FlacBlock[]; audio: Buffer } | null {
  if (buffer.length < 8 || buffer.toString('ascii', 0, 4) !== 'fLaC') return null
  const blocks: FlacBlock[] = []
  let offset = 4
  while (offset + 4 <= buffer.length) {
    const header = buffer[offset]
    const last = (header & 0x80) !== 0
    const type = header & 0x7f
    const length = buffer.readUIntBE(offset + 1, 3)
    const start = offset + 4
    const end = start + length
    if (end > buffer.length) return null
    blocks.push({ type, data: buffer.subarray(start, end) })
    offset = end
    if (last) return { blocks, audio: buffer.subarray(offset) }
  }
  return null
}

function writeFlacBlocks(blocks: FlacBlock[], audio: Buffer) {
  const parts: Buffer[] = [Buffer.from('fLaC', 'ascii')]
  blocks.forEach((block, index) => {
    const header = Buffer.alloc(4)
    header[0] = (index === blocks.length - 1 ? 0x80 : 0) | (block.type & 0x7f)
    header.writeUIntBE(block.data.length, 1, 3)
    parts.push(header, block.data)
  })
  parts.push(audio)
  return Buffer.concat(parts)
}

function vorbisComment(tags: OstAudioTags) {
  const comments = [
    ['TITLE', tags.title],
    ['ARTIST', tags.artist],
    ['ALBUM', tags.album],
    ['TRACKNUMBER', tags.track],
    ['LYRICS', tags.lyrics],
    ['UNSYNCEDLYRICS', tags.lyrics],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]?.trim()))

  const vendor = Buffer.from('vnweb', 'utf8')
  const parts: Buffer[] = []
  const vendorLength = Buffer.alloc(4)
  vendorLength.writeUInt32LE(vendor.length)
  parts.push(vendorLength, vendor)
  const count = Buffer.alloc(4)
  count.writeUInt32LE(comments.length)
  parts.push(count)
  for (const [key, value] of comments) {
    const text = Buffer.from(`${key}=${value.trim()}`, 'utf8')
    const length = Buffer.alloc(4)
    length.writeUInt32LE(text.length)
    parts.push(length, text)
  }
  return Buffer.concat(parts)
}

function u32be(value: number) {
  const buffer = Buffer.alloc(4)
  buffer.writeUInt32BE(value)
  return buffer
}

function pictureBlock(cover: OstAudioCover) {
  let width = 0
  let height = 0
  try {
    const info = imageSize(cover.data)
    width = info.width ?? 0
    height = info.height ?? 0
  } catch {
    // Keep zero dimensions when the image header cannot be read.
  }

  const mime = Buffer.from(cover.mime, 'ascii')
  return Buffer.concat([
    u32be(3),
    u32be(mime.length),
    mime,
    u32be(0),
    u32be(width),
    u32be(height),
    u32be(24),
    u32be(0),
    u32be(cover.data.length),
    cover.data,
  ])
}

export function writeFlacTags(buffer: Buffer, tags: OstAudioTags) {
  const parsed = readFlacBlocks(buffer)
  if (!parsed || parsed.blocks[0]?.type !== 0) return null
  const kept = parsed.blocks.filter(
    (block) => block.type !== 4 && block.type !== 6 && block.type !== 1,
  )
  const next = [...kept, { type: 4, data: vorbisComment(tags) }]
  if (tags.cover) next.push({ type: 6, data: pictureBlock(tags.cover) })
  return writeFlacBlocks(next, parsed.audio)
}
