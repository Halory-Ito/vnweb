'use client'

import { skipToken, useQuery } from '@tanstack/react-query'
import { useAtom } from 'jotai'
import { atomWithStorage } from 'jotai/utils'
import { useState } from 'react'

import { getGamePilgrimage } from '../game-pilgrimage-api'
import {
  PILGRIMAGE_NAME_OPTIONS,
  type PilgrimageNamePreference,
} from '../lib/pilgrimage-point-details'
import { getBangumiSubjectIds, parseExternalSourceIds } from '@/lib/external-source-ids'

const showPilgrimageMapAtom = atomWithStorage('vnweb.pilgrimage.show-map', false, undefined, {
  getOnInit: true,
})
const pilgrimageNamePreferenceAtom = atomWithStorage<PilgrimageNamePreference>(
  'vnweb.pilgrimage.name-preference',
  'translated',
  undefined,
  { getOnInit: true },
)

export function useGamePilgrimage(gameId: number, externalSourceIds: string) {
  const bangumiIds = getBangumiSubjectIds(parseExternalSourceIds(externalSourceIds) ?? [])
  const [selectedId, setSelectedId] = useState<number>()
  const [showMap, setShowMap] = useAtom(showPilgrimageMapAtom)
  const [storedNamePreference, setNamePreference] = useAtom(pilgrimageNamePreferenceAtom)
  const bangumiId =
    selectedId && bangumiIds.includes(selectedId) ? selectedId : (bangumiIds[0] ?? null)

  const query = useQuery({
    queryKey: ['game-pilgrimage', gameId, bangumiId],
    queryFn:
      bangumiId === null ? skipToken : ({ signal }) => getGamePilgrimage(gameId, bangumiId, signal),
    staleTime: 5 * 60 * 1_000,
    retry: false,
  })
  const points = query.data?.points ?? []
  const listPoints = showMap ? points : points.filter(({ image }) => Boolean(image))

  return {
    bangumiId,
    bangumiIds,
    selectBangumiId: (value: string) => setSelectedId(Number(value)),
    points,
    showMap,
    setShowMap,
    namePreference:
      PILGRIMAGE_NAME_OPTIONS.find(({ value }) => value === storedNamePreference)?.value ??
      'translated',
    selectNamePreference(value: string) {
      const option = PILGRIMAGE_NAME_OPTIONS.find((item) => item.value === value)
      if (option) setNamePreference(option.value)
    },
    count: listPoints.length,
    listPoints,
    isPending: query.isPending,
    isError: query.isError,
    isFetching: query.isFetching,
    retry: () => void query.refetch(),
  }
}
