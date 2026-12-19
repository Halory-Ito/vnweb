import dayjs from 'dayjs'
import { useAtom, useAtomValue } from 'jotai'
import { useEffect } from 'react'
import { toast } from 'sonner'

import { reminders } from '@/atom/birthday-reminders'
import { useAnniversaries } from '@/features/dashboard'

import type { CharacterRecord } from '@/types/character'

export function useBirthdayButton(
  character: Pick<CharacterRecord, 'id' | 'birthdayMonth' | 'birthdayDay'>,
) {
  const [entries, setEntries] = useAtom(reminders)
  const { id, birthdayMonth: month, birthdayDay: day } = character
  const enabled = Object.hasOwn(entries, id)
  const valid =
    month &&
    day &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= new Date(2000, month, 0).getDate()
  function toggle() {
    const next = { ...entries }
    if (enabled) delete next[id]
    else next[id] = ''
    setEntries(next)
    toast.success(enabled ? '已取消生日提醒' : '已开启每年' + month + '月' + day + '日的生日提醒')
  }
  return { valid, enabled, toggle }
}

export function useHasBirthdayReminders() {
  return Object.keys(useAtomValue(reminders)).length > 0
}

export function useBirthdayNotifications() {
  const [entries, setEntries] = useAtom(reminders)
  const { data, isSuccess } = useAnniversaries()
  useEffect(() => {
    if (!isSuccess) return
    const today = dayjs().format('YYYY-MM-DD')
    const pending = data.birthdays.filter(
      (item) => item.days === 0 && Object.hasOwn(entries, item.key) && entries[item.key] !== today,
    )
    if (!pending.length) return
    const next = { ...entries }
    for (const item of pending) {
      next[item.key] = today
      toast('今天是' + item.label + '的生日', {
        id: 'birthday-' + item.key + '-' + today,
        description: item.detail,
        duration: 10000,
      })
    }
    setEntries(next)
  }, [data, entries, isSuccess, setEntries])
}
