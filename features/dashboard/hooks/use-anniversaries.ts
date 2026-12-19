'use client'

import { useQuery } from '@tanstack/react-query'
import dayjs from 'dayjs'
import { useAtomValue } from 'jotai'
import { useCallback, useEffect, useState } from 'react'

import { getAnniversaries } from '../dashboard-api'
import { birthdayCountdown } from '../lib/birthday-countdown'
import { formatPlayDuration } from '../lib/format-utils'
import { reminders } from '@/atom/birthday-reminders'
import { showNsfwAtom } from '@/atom/global'

export function useAnniversaries() {
  const ids = Object.keys(useAtomValue(reminders)).map(Number).filter(Number.isSafeInteger)
  const include = useAtomValue(showNsfwAtom)
  const [day, setDay] = useState(() => dayjs().format('YYYY-MM-DD'))
  useEffect(() => {
    const timer = setTimeout(
      () => setDay(dayjs().format('YYYY-MM-DD')),
      dayjs().endOf('day').diff(dayjs()) + 1000,
    )
    return () => clearTimeout(timer)
  }, [day])
  return useQuery({
    queryKey: ['game-cards', 'anniversaries', day, include, ids],
    queryFn: ({ signal }) => getAnniversaries(include, ids, signal),
    select: useCallback(
      (data: Awaited<ReturnType<typeof getAnniversaries>>) => formatItems(data, day),
      [day],
    ),
    staleTime: 30000,
  })
}
function formatItems(data: Awaited<ReturnType<typeof getAnniversaries>>, today: string) {
  return {
    birthdays: data.birthdays
      .flatMap((b) => {
        const days = birthdayCountdown(today, b.month, b.day)
        return days === null
          ? []
          : [
              {
                days,
                birthday: b.month + '月' + b.day + '日',
                key: String(b.id),
                label: b.name,
                detail: b.title,
                href: `/game/info/${b.gameId}/characters`,
              },
            ]
      })
      .sort((a, b) => a.days - b.days || a.label.localeCompare(b.label)),
    history: [
      ...data.plays.map((p) => ({
        key: p.date + '-' + p.gameId,
        label: p.title,
        detail: formatPlayDuration(p.seconds),
        href: '/game/info/' + p.gameId,
        date: p.date,
      })),
      ...data.memories.map((m) => ({
        key: 'memory' + m.id,
        label: m.name || '回忆',
        detail: m.title,
        href: `/game/info/${m.gameId}/memory/${m.id}`,
        date: m.date,
      })),
    ].sort((a, b) => b.date.localeCompare(a.date)),
  }
}
