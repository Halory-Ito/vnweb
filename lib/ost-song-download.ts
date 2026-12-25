import { ENHANCED_QUALITY_OPTIONS, type EnhancedQuality } from '@/lib/settings/enhanced-quality'

export type OstSongDownloadKind = 'enhanced' | 'meting' | 'original'

export type OstSongDownloadOption = {
  value: string
  label: string
}

export type OstSongDownloadMeta = {
  name: string
  kind: OstSongDownloadKind
  defaultValue: string
  options: OstSongDownloadOption[]
}

export const OST_SONG_ORIGINAL_QUALITY = 'original'

export const ENHANCED_DOWNLOAD_OPTIONS: OstSongDownloadOption[] = ENHANCED_QUALITY_OPTIONS.map(
  (option) => ({ value: option.value, label: option.label }),
)

export function metingDownloadLabel(bitrate: number) {
  return bitrate >= 740 ? '无损' : bitrate + ' kbps'
}

export const ORIGINAL_DOWNLOAD_OPTIONS: OstSongDownloadOption[] = [
  { value: OST_SONG_ORIGINAL_QUALITY, label: '原始音质' },
]

export function metingBitrateFromEnhanced(quality: EnhancedQuality): number {
  return quality === 'standard' ? 128 : 320
}

export function sanitizeOstDownloadName(name: string): string {
  return (
    name
      .replace(/[\\/:*?"<>|\p{Cc}]/gu, '_')
      .trim()
      .slice(0, 120)
      .replace(/[. ]+$/, '') || 'track'
  )
}

const MIME_TO_EXT: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/flac': 'flac',
  'audio/x-flac': 'flac',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/wave': 'wav',
  'audio/ogg': 'ogg',
  'application/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/opus': 'opus',
}

export function extensionFromAudioHint(hint: {
  mediaType?: string
  contentType?: string
  url?: string
  filePath?: string
}): string {
  for (const value of [hint.filePath, hint.url]) {
    const match = value?.split(/[?#]/)[0]?.match(/\.([a-z0-9]{2,5})$/i)
    if (
      match?.[1] &&
      ['mp3', 'flac', 'wav', 'ogg', 'm4a', 'aac', 'opus'].includes(match[1].toLowerCase())
    ) {
      return match[1].toLowerCase()
    }
  }

  const mediaType = hint.mediaType?.trim().toLowerCase() ?? ''
  if (/^[a-z0-9]{2,5}$/.test(mediaType)) return mediaType

  const mime = hint.contentType?.split(';')[0]?.trim().toLowerCase() ?? ''
  if (MIME_TO_EXT[mime]) return MIME_TO_EXT[mime]

  return 'mp3'
}
