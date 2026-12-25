import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useAtomValue } from 'jotai'
import { useState } from 'react'
import { toast } from 'sonner'

import { captureShortcutsApi } from '../capture-api'
import { getGameCardList, launchGameById } from '@/api'
import { showNsfwAtom } from '@/atom/global'

const key = 'vnweb.capture.shortcuts'
export function useCaptureShortcuts(captureGame: (key: string) => void) {
  const [path, setPath] = useState('')
  const [missing, setMissing] = useState('')
  const client = useQueryClient()
  const includeNsfw = useAtomValue(showNsfwAtom)
  const games = useQuery({
    queryKey: ['capture-games', includeNsfw],
    queryFn: () => getGameCardList({ includeNsfw }),
  })
  const saved = useQuery({
    queryKey: [key],
    retry: false,
    queryFn: async () => {
      let legacy: string[] = []
      try {
        const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
        if (Array.isArray(value))
          legacy = value.filter((id) => typeof id === 'string' && /^[1-9][0-9]{0,15}$/.test(id))
      } catch {
        /* Local file remains available when browser storage is blocked. */
      }
      const result = await captureShortcutsApi({ action: 'load', legacy })
      if (legacy.length)
        try {
          localStorage.removeItem(key)
        } catch {
          /* Import is idempotent. */
        }
      return result
    },
  })
  const ids = saved.data ?? []
  const save = useMutation({
    mutationFn: captureShortcutsApi,
    onMutate: () => client.cancelQueries({ queryKey: [key] }),
    onSuccess: (data) => client.setQueryData([key], data),
    onError: () => toast.error('无法保存游戏快捷方式'),
  })
  const launch = useMutation({
    mutationFn: ({ id, exe }: { id: string; exe?: string }) =>
      launchGameById(Number(id), exe, true),
    retry: false,
  })
  function start(id: string, exe?: string) {
    if (launch.isPending) return
    setMissing('')
    launch.mutate(
      { id, exe },
      {
        onSuccess: ({ data }) => {
          void client.invalidateQueries({ queryKey: ['game-cards'] })
          void client.invalidateQueries({ queryKey: ['game', id] })
          if (data.magpie?.warning) toast.warning(data.magpie.warning)
          for (const warning of data.toolWarnings ?? []) toast.warning(warning)
          if (data.lunaTranslator?.warning) toast.warning(data.lunaTranslator.warning)
          if (data.captureKey) captureGame(data.captureKey)
          else toast.error('游戏已启动，请手动选择捕获窗口')
        },
        onError: (error) => {
          const detail = isAxiosError(error) ? error.response?.data : null
          if (detail?.requireExePath) {
            setPath('')
            setMissing(id)
            return
          }
          toast.error(detail?.error || '游戏启动失败')
        },
      },
    )
  }
  const list = games.data ?? []
  const byId = new Map(list.map((game) => [String(game.id), game]))
  return {
    games,
    saved,
    choices: list.filter((game) => !ids.includes(String(game.id))),
    shortcuts: ids.flatMap((id) => byId.get(id) ?? []),
    add: (id: string) => {
      if (id && !ids.includes(id)) save.mutate({ action: 'add', id })
    },
    remove: (id: string) => save.mutate({ action: 'remove', id }),
    start,
    launching: launch.isPending,
    busy: launch.isPending || save.isPending || saved.isLoading,
    current: launch.variables?.id,
    dialog: {
      open: !!missing,
      onOpenChange: (open: boolean) => {
        if (!open) setMissing('')
      },
      value: path,
      onValueChange: setPath,
      isLaunching: launch.isPending,
      onConfirm: () => {
        if (path.trim()) start(missing, path.trim())
        else toast.error('请填写游戏可执行文件路径')
      },
    },
  }
}
