import { useQuery } from '@tanstack/react-query'
import { useAtomValue } from 'jotai'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  filterRecordActivityDays,
  groupRecordActivity,
  normalizeRecordActivityKeyword,
} from '../lib/record-activity'
import { getRecordActivityApi, recordActivityQueryKey } from '@/api/record'
import { showNsfwAtom } from '@/atom/global'

import type { RecordActivityFilter } from '../lib/record-activity'

const KEYWORD_DEBOUNCE_MS = 300

export function useRecordActivity() {
  const includeNsfw = useAtomValue(showNsfwAtom)
  const [kind, setKind] = useState<RecordActivityFilter>('all')
  const [keyword, setDraftKeyword] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')
  const keywordTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const cancelPendingKeyword = useCallback(() => {
    clearTimeout(keywordTimer.current)
    keywordTimer.current = undefined
  }, [])

  useEffect(() => cancelPendingKeyword, [cancelPendingKeyword])

  function setKeyword(value: string, isComposing = false) {
    setDraftKeyword(value)
    cancelPendingKeyword()
    if (isComposing) return

    const normalizedKeyword = normalizeRecordActivityKeyword(value)
    if (!normalizedKeyword) {
      setAppliedKeyword('')
      return
    }

    keywordTimer.current = setTimeout(() => {
      keywordTimer.current = undefined
      setAppliedKeyword(normalizedKeyword)
    }, KEYWORD_DEBOUNCE_MS)
  }

  const query = useQuery({
    queryKey: [...recordActivityQueryKey, 'timeline', includeNsfw],
    queryFn: ({ signal }) => getRecordActivityApi(includeNsfw, signal),
  })
  const allDays = useMemo(() => (query.data ? groupRecordActivity(query.data) : []), [query.data])
  const games = query.data?.games
  const days = useMemo(
    () => (games ? filterRecordActivityDays(allDays, games, kind, appliedKeyword) : allDays),
    [allDays, games, kind, appliedKeyword],
  )

  return {
    ...query,
    days,
    kind,
    setKind,
    keyword,
    setKeyword,
    cancelPendingKeyword,
    isFiltered: kind !== 'all' || Boolean(appliedKeyword),
    filterKey: `${kind}:${appliedKeyword}`,
  }
}
