'use client'

import { CakeIcon } from 'lucide-react'

import {
  useBirthdayButton,
  useBirthdayNotifications,
  useHasBirthdayReminders,
} from '../hooks/use-birthday-reminders'
import { Button } from '@/components/ui/button'

import type { CharacterRecord } from '@/types/character'

export function BirthdayButton({
  character,
}: {
  character: Pick<CharacterRecord, 'id' | 'birthdayMonth' | 'birthdayDay'>
}) {
  const { valid, enabled, toggle } = useBirthdayButton(character)
  if (!valid) return null
  return (
    <Button
      type="button"
      variant="outline"
      size="default"
      aria-pressed={enabled}
      onClick={toggle}
      className="aria-pressed:text-primary"
    >
      <CakeIcon />
      {enabled ? '取消提醒' : '生日提醒'}
    </Button>
  )
}

export function BirthdayReminders() {
  const enabled = useHasBirthdayReminders()
  return enabled ? <BirthdayListener /> : null
}

function BirthdayListener() {
  useBirthdayNotifications()
  return null
}
