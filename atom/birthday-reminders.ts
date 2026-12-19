import { atomWithStorage } from 'jotai/utils'

export const reminders = atomWithStorage<Record<string, string>>('character-birthday-reminders', {})
