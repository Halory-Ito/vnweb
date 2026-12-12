import { useEffect, useMemo, useState, type RefObject } from 'react'

import type { RecordActivityDay } from '../lib/record-activity'

const BATCH = 32
export function useTimelineDays(
  days: RecordActivityDay[],
  filter: string,
  horizontal: boolean,
  ref: RefObject<HTMLDivElement | null>,
) {
  const [page, setPage] = useState({ filter, limit: BATCH })
  const limit = page.filter === filter ? page.limit : BATCH
  const visible = useMemo(() => days.slice(0, limit), [days, limit])
  useEffect(() => {
    const root = ref.current
    const last = root?.firstElementChild?.lastElementChild
    if (!root || !last || limit >= days.length) return
    if (typeof IntersectionObserver === 'undefined') {
      setPage({ filter, limit: days.length })
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setPage({ filter, limit: limit + BATCH })
      },
      { root, rootMargin: horizontal ? '0px 800px' : '800px 0px' },
    )
    observer.observe(last)
    return () => observer.disconnect()
  }, [days, filter, limit, horizontal, ref])
  return visible
}
