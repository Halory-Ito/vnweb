'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'

import { updateGameSettingsById } from '@/api'
import {
  GAME_MAGPIE_LAUNCH_MODE_OPTIONS,
  normalizeGameMagpieConfig,
} from '@/lib/settings/magpie-settings'

import type { GameDetail } from '@/types'
import type { GameMagpieConfig, GameMagpieLaunchMode } from '@/types/magpie'

function getErrorMessage(error: unknown, fallback: string): string {
  const err = error as { response?: { data?: { error?: string } }; message?: string }
  return err.response?.data?.error || err.message || fallback
}

export function useGameMagpieSettings(game: GameDetail) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [form, setForm] = useState<GameMagpieConfig>(() =>
    normalizeGameMagpieConfig(game.magpieConfig),
  )

  const setLaunchMode = (launchMode: GameMagpieLaunchMode) => {
    setForm((prev) => ({ ...prev, launchMode }))
  }

  const saveMutation = useMutation({
    mutationFn: () => updateGameSettingsById(game.id, { magpieConfig: form }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['game', String(game.id)] })
      router.refresh()
      toast.success('游戏 Magpie 设置已保存')
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, '保存游戏 Magpie 设置失败'))
    },
  })

  return {
    launchMode: form.launchMode,
    launchModeOptions: GAME_MAGPIE_LAUNCH_MODE_OPTIONS,
    isSaving: saveMutation.isPending,
    setLaunchMode,
    handleSubmit: (event: React.FormEvent) => {
      event.preventDefault()
      if (!saveMutation.isPending) saveMutation.mutate()
    },
  }
}
