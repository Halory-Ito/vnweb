import { queryOptions, skipToken } from '@tanstack/react-query'

import { getOstSongs } from '@/api/ost'

export function ostSongsQuery(id: number | null) {
  return queryOptions({
    queryKey: ['ost-songs', id],
    queryFn: id === null ? skipToken : ({ signal }) => getOstSongs(id, signal),
    staleTime: 30000,
  })
}
