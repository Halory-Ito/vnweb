import { api } from '@/lib/request-utils'
type Artwork = {
  id: string
  cover: string | null
  bg?: string | null
  gameId?: number
  original?: string
}
export function awardArtApi(ids: string, remote: boolean, nsfw: boolean, signal: AbortSignal) {
  return api.request<Artwork[]>({
    method: 'get',
    url: '/record/awards',
    params: { ids, remote: Number(remote), nsfw: Number(nsfw) },
    signal,
  })
}
