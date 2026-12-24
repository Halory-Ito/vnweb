import dayjs from 'dayjs'

import { parseMetingRef } from '../meting-types'
import { getMetingDetails, getOstAlbumDetails, getOstPlaylistDetails } from '../ost-api'

import type { UnifiedAlbumDetails } from '../types'

export type OstService = 'enhanced-api' | 'meting-api'

export function toDisplayDate(date: string | null | undefined): string {
  if (!date) return '-'
  const d = dayjs(date)
  return d.isValid() ? d.format('YYYY-MM-DD') : '-'
}

export async function getAlbumDetails(
  service: OstService,
  ref: string | number,
): Promise<UnifiedAlbumDetails> {
  const input = parseMetingRef(String(ref))
  if (input.type !== 'album' && input.type !== 'playlist') {
    throw new Error('仅支持导入专辑或歌单')
  }
  const details =
    service === 'enhanced-api'
      ? input.type === 'playlist'
        ? await getOstPlaylistDetails(input.id)
        : await getOstAlbumDetails(input.id)
      : await getMetingDetails(input)
  return { ...details, sourceRef: `${input.server}:${input.type}:${input.id}` }
}
