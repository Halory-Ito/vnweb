'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { toast } from 'sonner'

import { launchGameById, stopGameById } from '@/api'
import { recordActivityQueryKey } from '@/api/record'
import { gameRuntimeQuery } from '@/lib/game-library-queries'

import type { GameDetail } from '@/types'

export function useGamePlaySession(game: GameDetail) {
  const [isRunning, setIsRunning] = useState(game.isRunning)
  const [exePathOpen, setExePathOpen] = useState(false)
  const [exePathInput, setExePathInput] = useState('')
  const autoStopLockRef = useRef(false)
  const queryClient = useQueryClient()

  useEffect(() => {
    setIsRunning(game.isRunning)
    if (game.isRunning) {
      autoStopLockRef.current = false
    }
  }, [game.id, game.isRunning, game.currentSessionSeconds])

  const launchMutation = useMutation({
    mutationFn: (exePath?: string) => launchGameById(game.id, exePath),
    onSuccess: async (result) => {
      autoStopLockRef.current = false
      queryClient.setQueryData(['game-runtime', game.id], {
        isRunning: true,
        currentSessionSeconds: 0,
      })
      setIsRunning(true)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['game', String(game.id)] }),
        queryClient.invalidateQueries({ queryKey: ['game-sidebar'] }),
        queryClient.invalidateQueries({ queryKey: ['collections'] }),
      ])
      toast.success('游戏已启动')
      if (result.data.magpie?.warning) {
        toast.warning(result.data.magpie.warning)
      }
      for (const warning of result.data.toolWarnings ?? []) toast.warning(warning)
      if (result.data.lunaTranslator?.warning) {
        toast.warning(result.data.lunaTranslator.warning)
      }
    },
    onError: (error) => {
      const detail = isAxiosError<{ error?: string; requireExePath?: boolean }>(error)
        ? error.response?.data
        : undefined

      if (detail?.requireExePath) {
        setExePathInput(game.exePath || '')
        setExePathOpen(true)
        return
      }
      toast.error(detail?.error || error.message || '启动失败')
    },
  })

  const stopMutation = useMutation({
    mutationFn: () => stopGameById(game.id),
    onSuccess: async () => {
      autoStopLockRef.current = true
      queryClient.removeQueries({ queryKey: ['game-runtime', game.id] })
      setIsRunning(false)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['game', String(game.id)] }),
        queryClient.invalidateQueries({ queryKey: ['game-records', game.id] }),
        queryClient.invalidateQueries({ queryKey: recordActivityQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['game-cards'] }),
        queryClient.invalidateQueries({ queryKey: ['collections'] }),
      ])
      toast.success('游戏已结束')
    },
    onError: (error) => {
      const detail = isAxiosError<{ error?: string }>(error) ? error.response?.data : undefined
      toast.error(detail?.error || error.message || '结束失败')
    },
  })

  const runtimeQuery = useQuery({
    ...gameRuntimeQuery(game.id),
    enabled: isRunning && !stopMutation.isPending,
    select: (runtime) => runtime.isRunning,
    refetchInterval: () => (typeof document !== 'undefined' && document.hidden ? 10000 : 3000),
    refetchIntervalInBackground: true,
  })

  useEffect(() => {
    const runtime = runtimeQuery.data
    if (!isRunning || runtime !== false || stopMutation.isPending) {
      return
    }

    if (autoStopLockRef.current) {
      return
    }

    autoStopLockRef.current = true
    setIsRunning(false)
    queryClient.removeQueries({ queryKey: ['game-runtime', game.id] })
    void Promise.all([
      queryClient.invalidateQueries({ queryKey: ['game', String(game.id)] }),
      queryClient.invalidateQueries({ queryKey: ['game-records', game.id] }),
      queryClient.invalidateQueries({ queryKey: recordActivityQueryKey }),
      queryClient.invalidateQueries({ queryKey: ['game-cards'] }),
      queryClient.invalidateQueries({ queryKey: ['collections'] }),
    ])
    toast.success('检测到游戏已关闭，已自动保存本次游玩记录')
  }, [game.id, isRunning, queryClient, runtimeQuery.data, stopMutation.isPending])

  const confirmExePath = () => {
    const nextExePath = exePathInput.trim()
    if (!nextExePath) {
      toast.error('请填写游戏可执行文件路径')
      return
    }
    setExePathOpen(false)
    launchMutation.mutate(nextExePath)
  }

  return {
    isRunning,
    headerProps: {
      isRunning,
      isLaunching: launchMutation.isPending,
      isStopping: stopMutation.isPending,
      onLaunch: () => launchMutation.mutate(undefined),
      onStop: () => stopMutation.mutate(),
    },
    exePathDialog: {
      open: exePathOpen,
      onOpenChange: setExePathOpen,
      isLaunching: launchMutation.isPending,
      onConfirm: confirmExePath,
      inputProps: {
        value: exePathInput,
        onChange: (event: ChangeEvent<HTMLInputElement>) => setExePathInput(event.target.value),
        onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            confirmExePath()
          }
        },
      },
    },
  }
}
