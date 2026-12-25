import { writeFlacTags } from './ost-flac-tags'
import { stripMp3Tags, writeMp3Tags } from './ost-id3-tags'

export type OstAudioCover = {
  mime: string
  data: Buffer
}

export type OstAudioTags = {
  title: string
  artist: string
  album: string
  track: string
  lyrics: string
  cover: OstAudioCover | null
}

export function detectOstAudioFormat(buffer: Buffer): 'mp3' | 'flac' | null {
  if (buffer.length >= 4 && buffer.toString('ascii', 0, 4) === 'fLaC') return 'flac'
  if (buffer.length >= 3 && buffer.toString('ascii', 0, 3) === 'ID3') return 'mp3'
  if (buffer.length >= 2 && buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0) return 'mp3'
  return null
}

export function embedOstAudioTags(buffer: Buffer, tags: OstAudioTags): Buffer {
  const format = detectOstAudioFormat(buffer)
  if (format === 'flac') return writeFlacTags(buffer, tags) ?? buffer
  if (format === 'mp3') return writeMp3Tags(stripMp3Tags(buffer), tags)
  return buffer
}
