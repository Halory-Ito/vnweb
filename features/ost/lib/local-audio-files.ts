export const OST_AUDIO_FILE_ACCEPT = '.mp3,.flac,.wav,.ogg,.m4a,.aac,.opus,.lrc,audio/*'
export const OST_COVER_FILE_ACCEPT =
  'image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif,.png,.jpg,.jpeg,.webp,.gif,.bmp,.avif'

const AUDIO_EXT_SET = new Set(['mp3', 'flac', 'wav', 'ogg', 'm4a', 'aac', 'opus'])

export type LocalAudioDraft = {
  id: string
  file: File
  name: string
  mediaType: string
  lyricsText: string
}

export function getFileExtension(fileName: string): string {
  const index = fileName.lastIndexOf('.')
  if (index <= 0 || index === fileName.length - 1) return ''
  return fileName.slice(index + 1).toLowerCase()
}

export function stripFileExtension(fileName: string): string {
  const index = fileName.lastIndexOf('.')
  return index > 0 ? fileName.slice(0, index) : fileName
}

export function isSupportedAudioFile(file: File): boolean {
  const ext = getFileExtension(file.name)
  if (AUDIO_EXT_SET.has(ext)) return true
  return file.type.startsWith('audio/')
}

export function isLyricFile(file: File): boolean {
  return getFileExtension(file.name) === 'lrc'
}

export async function parseLocalAudioSelection(fileList: FileList | File[]): Promise<{
  audioDrafts: LocalAudioDraft[]
  unmatchedLyrics: Map<string, string>
  ignoredCount: number
}> {
  const files = Array.from(fileList)
  const lyricByBase = new Map<string, string>()
  const audioFiles: File[] = []
  let ignoredCount = 0

  for (const file of files) {
    if (isLyricFile(file)) {
      const baseKey = stripFileExtension(file.name).trim().toLowerCase()
      if (baseKey) {
        try {
          lyricByBase.set(baseKey, (await file.text()).trim())
        } catch {
          // Ignore unreadable lrc file
        }
      }
      continue
    }

    if (isSupportedAudioFile(file)) {
      audioFiles.push(file)
    } else {
      ignoredCount += 1
    }
  }

  const usedLyricKeys = new Set<string>()
  const audioDrafts: LocalAudioDraft[] = audioFiles.map((file, index) => {
    const baseName = stripFileExtension(file.name).trim() || file.name
    const baseKey = baseName.toLowerCase()
    const matchedLyric = lyricByBase.get(baseKey) ?? ''
    if (matchedLyric) usedLyricKeys.add(baseKey)
    return {
      id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      name: baseName,
      mediaType: getFileExtension(file.name),
      lyricsText: matchedLyric,
    }
  })

  const unmatchedLyrics = new Map<string, string>()
  for (const [key, content] of lyricByBase.entries()) {
    if (!usedLyricKeys.has(key)) {
      unmatchedLyrics.set(key, content)
    }
  }

  return { audioDrafts, unmatchedLyrics, ignoredCount }
}
