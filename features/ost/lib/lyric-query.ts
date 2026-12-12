import { queryOptions } from '@tanstack/react-query'

import { fetchLyricTextApi } from '../ost-api'
export function lyricQuery(path: string) {
  return queryOptions({
    queryKey: ['ost-player-lyrics', path],
    queryFn: ({ signal }) => fetchLyricTextApi(path, signal),
  })
}
