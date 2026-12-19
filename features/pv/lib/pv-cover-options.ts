import { parseVideoLink } from '@/lib/video-link'

export function pvCoverOptions(url: string, original?: string) {
  const video = parseVideoLink(url)
  if (video?.platform === 'youtube') {
    const id = new URL(video.url).searchParams.get('v')
    return ['maxresdefault', 'sddefault', 'hqdefault', 'mqdefault', 'default'].map(
      (size) => `https://i.ytimg.com/vi/${id}/${size}.jpg`,
    )
  }
  if (!original) return []
  if (!/^https:\/\/(?:[\w-]+\.)*hdslb\.com\//i.test(original)) return [original]
  const base = original.split(/[?#]/)[0].split('@')[0]
  return [
    base,
    ...[1280, 960, 640, 320].map((width) => `${base}@${width}w_${(width * 9) / 16}h_1c.webp`),
  ]
}

export function isVideoCover(cover?: string) {
  return !!cover && /^https:\/\/(?:[\w-]+\.)*(?:hdslb|ytimg)\.com\//i.test(cover)
}
