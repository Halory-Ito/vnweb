import { useQuery } from '@tanstack/react-query'
import { useAtomValue } from 'jotai'

import { awardArtApi } from '../awards-api'
import { showNsfwAtom } from '@/atom/global'
import { getProxyImageUrl } from '@/lib/proxy-image'

export type Entry = {
  title: string
  brand: string
  label: string
  first: boolean
  vnId?: string | null
  rank?: number
}
function useLandscape(src: string) {
  return useQuery({
    queryKey: ['award-landscape', src],
    enabled: !!src,
    staleTime: 3600000,
    queryFn: () =>
      new Promise<boolean>((resolve) => {
        const image = new Image()
        image.onload = () => resolve(image.naturalWidth > image.naturalHeight)
        image.onerror = () => resolve(false)
        image.src = src
      }),
  }).data
}

function useArt(ids: string, remote: boolean, nsfw: boolean) {
  return useQuery({
    queryKey: ['award-art', 'cover-first', ids, remote, nsfw],
    enabled: !!ids,
    queryFn: async ({ signal }) => (await awardArtApi(ids, remote, nsfw, signal)).data,
    staleTime: remote ? 3600000 : 60000,
    retry: false,
  })
}
export function useAwardCovers(rows: Entry[], enabled = true) {
  const nsfw = useAtomValue(showNsfwAtom)
  const ids = [...new Set(rows.flatMap((row) => (row.vnId ? [row.vnId] : [])))]
  const local = useArt(enabled ? ids.join(',') : '', false, nsfw)
  const missing = ids.filter((id) => !local.data?.some((item) => item.id === id && item.cover))
  const remote = useArt(!enabled || local.isPending ? '' : missing.join(','), true, nsfw)
  return rows.map((row) => {
    const game = local.data?.find((item) => item.id === row.vnId)
    const online = remote.data?.find((item) => item.id === row.vnId)
    const cover = game?.cover || online?.cover || game?.bg || online?.bg
    const gameId = game?.gameId
    return {
      ...row,
      src: getProxyImageUrl(cover || ''),
      inLibrary: Boolean(gameId),
      href: gameId ? '/game/info/' + gameId : row.vnId ? 'https://vndb.org/' + row.vnId : undefined,
    }
  })
}

export function useAwardStage(rows: Entry[], moe: boolean) {
  const nsfw = useAtomValue(showNsfwAtom)
  const featured = moe ? rows : rows.slice(0, 3)
  const ids = [...new Set(featured.flatMap((row) => (row.vnId ? [row.vnId] : [])))]
  const local = useArt(ids.join(','), false, nsfw)
  const winnerId = featured[0]?.vnId
  const winner = local.data?.find((item) => item.id === winnerId)
  const localCover = getProxyImageUrl(winner?.cover || '')
  const localWide = useLandscape(localCover)
  const missing = ids.filter((id) => {
    const game = local.data?.find((item) => item.id === id)
    return !game?.cover || (id === winnerId && localWide === false)
  })
  const remote = useArt(
    local.isPending && !local.isError && ids.length ? '' : missing.join(','),
    true,
    nsfw,
  )
  const onlineWinner = remote.data?.find((item) => item.id === winnerId)
  const remoteCover = getProxyImageUrl(onlineWinner?.cover || '')
  const remoteWide = useLandscape(remoteCover)
  const bg = getProxyImageUrl(winner?.bg?.trim() || '')
  const preferredCover =
    (localWide && localCover) || (remoteWide && remoteCover) || localCover || remoteCover
  return featured.map((row) => {
    const game = local.data?.find((item) => item.id === row.vnId)
    const online = remote.data?.find((item) => item.id === row.vnId)
    const cover = game?.cover || online?.cover || game?.bg?.trim() || online?.bg
    return {
      ...row,
      cover: getProxyImageUrl(cover || ''),
      hero: preferredCover || bg || onlineWinner?.bg || '',
      fallback:
        [localCover, remoteCover, bg, onlineWinner?.bg].find(
          (src) => src && src !== preferredCover,
        ) || '',
      original: game?.original,
      href: game?.gameId
        ? '/game/info/' + game.gameId
        : row.vnId
          ? 'https://vndb.org/' + row.vnId
          : undefined,
    }
  })
}
