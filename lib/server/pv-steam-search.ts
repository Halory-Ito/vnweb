import { fetchSteamAppDetails, STEAM_REQUEST_TIMEOUT_MS } from '@/app/api/game/steam-import/_shared'
import { api } from '@/lib/request-utils'

const pageSize = 4

async function steamIds(keyword: string, signal: AbortSignal) {
  const direct = keyword.match(
    /^(?:https?:\/\/store\.steampowered\.com\/app\/)?([1-9]\d{0,9})(?:[/?#].*)?$/i,
  )
  if (direct) return [Number(direct[1])]
  const { data } = await api.request<{ items?: { id: number }[] }>({
    method: 'GET',
    url: 'https://store.steampowered.com/api/storesearch/',
    params: { term: keyword, l: 'schinese', cc: 'CN' },
    timeout: STEAM_REQUEST_TIMEOUT_MS,
    signal,
  })
  return [
    ...new Set(
      (data.items ?? [])
        .map((item) => Number(item.id))
        .filter((id) => Number.isSafeInteger(id) && id > 0),
    ),
  ]
}

export async function searchSteamVideos(keyword: string, page: number, signal: AbortSignal) {
  const ids = await steamIds(keyword, signal)
  const end = page * pageSize
  const batch = ids.slice(end - pageSize, end)
  const games = await Promise.all(batch.map((id) => fetchSteamAppDetails(id, signal)))
  signal.throwIfAborted()
  if (batch.length && !games.some(Boolean)) throw new Error('Steam 游戏详情读取失败')
  const items = games.flatMap((game) =>
    (game?.movies ?? []).flatMap((movie, index) => {
      const url = [
        movie.hls_h264,
        movie.dash_h264,
        movie.mp4?.max,
        movie.mp4?.[480],
        movie.webm?.max,
        movie.webm?.[480],
      ]
        .map((value) => value?.trim())
        .find(
          (value) =>
            value &&
            /^https?:\/\//i.test(value) &&
            /\.(?:m3u8|mpd|mp4|webm)(?:[?#]|$)/i.test(value),
        )
      if (!url) return []
      return [
        {
          title: movie.name?.trim() || (game?.name || 'Steam') + ' PV ' + (index + 1),
          author: game?.name || 'Steam',
          duration: null,
          cover: movie.thumbnail || game?.header_image || '',
          url,
        },
      ]
    }),
  )
  return { items, nextPage: end < ids.length ? page + 1 : null }
}
