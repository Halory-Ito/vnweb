export function parseVideoLink(input: unknown) {
  if (typeof input !== 'string' || input.length > 2048 || !URL.canParse(input)) return null
  const url = new URL(input)
  if (!['https:', 'http:'].includes(url.protocol)) return null
  if (['www.bilibili.com', 'bilibili.com', 'm.bilibili.com'].includes(url.hostname)) {
    const id = url.pathname.match(/^\/video\/(BV[\da-zA-Z]{10}|av\d+)\/?$/)?.[1]
    const page = url.searchParams.get('p')
    if (id)
      return {
        platform: 'bilibili' as const,
        url:
          'https://www.bilibili.com/video/' +
          id +
          (page && /^[1-9]\d{0,3}$/.test(page) ? '?p=' + page : ''),
      }
  }
  if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(url.hostname)) {
    const id =
      url.hostname === 'youtu.be'
        ? url.pathname.slice(1)
        : url.pathname === '/watch'
          ? url.searchParams.get('v')
          : url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)\/?$/)?.[1]
    if (id && /^[\w-]{11}$/.test(id))
      return { platform: 'youtube' as const, url: 'https://www.youtube.com/watch?v=' + id }
  }
  return null
}
