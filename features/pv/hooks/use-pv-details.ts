import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'

import { getPvPublication } from '../pv-api'
import { useDebounce } from '@/hooks/use-debounce'
import { parseVideoLink } from '@/lib/video-link'

import type { PvMetadata } from '@/types/pv'

export function usePvDetails(
  url: string,
  value: PvMetadata,
  onChange: (value: PvMetadata) => void,
) {
  const link = parseVideoLink(url)?.url ?? ''
  const stable = useDebounce(link, 450)
  const applied = useRef('')
  const publication = useQuery({
    queryKey: ['pv-publication', stable],
    queryFn: ({ signal }) => getPvPublication(stable, signal),
    enabled:
      !!stable &&
      stable === link &&
      (!value.publishedAt || !value.uploader) &&
      applied.current !== link,
    staleTime: 300000,
    retry: false,
    refetchOnWindowFocus: false,
  })
  useEffect(() => {
    if (!link || stable !== link || !publication.data || applied.current === link) return
    applied.current = link
    const publishedAt = value.publishedAt || publication.data.publishedAt
    const uploader = value.uploader || publication.data.uploader
    if (publishedAt || uploader)
      onChange({ ...value, publishedAt, uploader, year: publishedAt?.slice(0, 4) || value.year })
  }, [stable, link, publication.data, value, onChange])
}
