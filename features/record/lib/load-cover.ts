import { getProxyImageUrl } from '@/lib/proxy-image'
export async function loadCover(src: string) {
  if (!src) return null
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.src = getProxyImageUrl(src)
  try {
    await image.decode()
    return image
  } catch {
    return null
  }
}
