export const toDisplayDate = (value: string | null) => {
  if (!value) {
    return '-'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '-'
  }

  return date.toLocaleString('zh-CN', { hour12: false })
}

export const getHostname = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return '未知来源'
  }
}

export function getPlayableUrl(value: string) {
  try {
    const url = new URL(value, 'https://local.invalid')
    return url.protocol === 'http:' || url.protocol === 'https:' ? value : ''
  } catch {
    return ''
  }
}

export function getDirectPvUrl(value: string) {
  const url = getPlayableUrl(value.trim())
  if (!url) return ''
  const { pathname } = new URL(url, 'https://local.invalid')
  return /\.(mp4|webm|ogg|ogv|mov|mkv|avi|m4v|m3u8|mpd|ism|isml)$/i.test(pathname) ? url : ''
}

export const isHlsUrl = (url: string) =>
  /\.m3u8$/i.test(new URL(url, 'https://local.invalid').pathname)
