import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import { useLaunchToolDrag } from './use-launch-tool-drag'
import { getLaunchToolsApi, updateLaunchToolsApi } from '@/api'
import { LAUNCH_TOOL_REGISTRY } from '@/lib/settings/launch-tools'

import type { LaunchTool } from '@/types'

const queryKey = ['launch-tools']
export function useLaunchToolsSettings() {
  const [editor, setEditor] = useState<LaunchTool | 'new' | null>(null)
  const [removing, setRemoving] = useState<LaunchTool | null>(null)
  const client = useQueryClient()
  const query = useQuery({ queryKey, queryFn: getLaunchToolsApi })
  const save = useMutation({
    mutationFn: updateLaunchToolsApi,
    onMutate: () => client.cancelQueries({ queryKey }),
    onSuccess: (next, change) => {
      client.setQueryData(queryKey, next)
      if ('tool' in change || 'remove' in change) setEditor(null)
      if ('remove' in change) setRemoving(null)
      for (const key of ['magpie-settings', 'luna-translator-settings'])
        void client.invalidateQueries({ queryKey: [key] })
    },
    onError: (error) =>
      toast.error(
        (error as { response?: { data?: { error?: string } } }).response?.data?.error ||
          '保存联动软件失败',
      ),
  })
  const tools = query.data ?? LAUNCH_TOOL_REGISTRY
  const pending = save.isPending ? save.variables : undefined
  const drag = useLaunchToolDrag(
    tools.map((t) => t.id),
    (order) => save.mutate({ order }),
    save.isPending || !query.data || !!editor || !!removing,
  )
  const ids = drag.preview?.ids ?? (pending && 'order' in pending ? pending.order : undefined)
  const items = ids ? ids.flatMap((id) => tools.filter((t) => t.id === id)) : tools
  const canRestore = LAUNCH_TOOL_REGISTRY.some((b) => !tools.some((t) => t.id === b.id))
  return {
    items,
    drag,
    editor,
    setEditor,
    removing,
    setRemoving,
    canRestore,
    save: save.mutate,
    busy: save.isPending,
    query,
  }
}
