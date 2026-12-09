import { useStatusColors } from '@/features/appearance'
import { useGameStatusNames } from '@/hooks/use-game-status-names'
import { normalizeGamePlayStatus } from '@/lib/game-status'
import { getStatusColor } from '@/lib/settings/status-settings'

export function useGameCardTitleColor(status?: number | null) {
  const colors = useStatusColors()
  const { data: statusNames } = useGameStatusNames()

  if (typeof status !== 'number' || Number.isNaN(status)) return undefined

  return getStatusColor(colors, normalizeGamePlayStatus(status, statusNames))
}
