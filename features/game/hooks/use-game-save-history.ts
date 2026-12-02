import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import { listGameSaveHistory, restoreGameSave } from '../game-save-api'

import type { GameSaveSnapshot } from '../game-save-api'

export function getSaveHistoryError(error: unknown) {
  const responseError = error as { response?: { data?: { error?: string } }; message?: string }
  return responseError?.response?.data?.error || responseError?.message || '存档操作失败'
}

export function useGameSaveHistory(gameId: number) {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<GameSaveSnapshot | null>(null)
  const history = useQuery({
    queryKey: ['game-save-history', gameId],
    queryFn: () => listGameSaveHistory(gameId),
    enabled: open,
    retry: false,
  })
  const restore = useMutation({
    mutationFn: (snapshotId: string) => restoreGameSave(gameId, snapshotId),
    onSuccess: async () => {
      setSelected(null)
      await history.refetch()
      toast.success('存档已恢复')
    },
    onError: (error) => toast.error(getSaveHistoryError(error)),
  })

  function changeOpen(next: boolean) {
    if (restore.isPending) return
    if (!next) setSelected(null)
    setOpen(next)
  }

  return { open, changeOpen, selected, setSelected, history, restore }
}
