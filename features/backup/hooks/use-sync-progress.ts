import { useQuery, useQueryClient } from '@tanstack/react-query'
import { atom, useAtom } from 'jotai'
import { useEffect } from 'react'
import { toast } from 'sonner'

import {
  getUploadSyncProgressApi,
  getDownloadSyncProgressApi,
  backupRestoreStatusQueryKey,
} from '../sync-server-api'

type Task = { id: string; started: number }
const tasks = { upload: atom<Task | null>(null), download: atom<Task | null>(null) }

export function useSyncProgress(
  direction: keyof typeof tasks,
  refreshRemote?: (silent: boolean) => Promise<unknown>,
) {
  const [task, setTask] = useAtom(tasks[direction])
  const client = useQueryClient()
  const upload = direction === 'upload'
  const { data, error } = useQuery({
    queryKey: ['sync-progress', direction, task?.id],
    enabled: !!task,
    queryFn: async ({ signal }) => {
      if (!task || Date.now() - task.started > 6 * 60 * 60 * 1000)
        throw new Error('备份进度查询超时，请检查服务端任务状态')
      const response = await (upload ? getUploadSyncProgressApi : getDownloadSyncProgressApi)(
        task.id,
        signal,
      )
      return response.data.data
    },
    refetchInterval: () => (typeof document !== 'undefined' && document.hidden ? 5000 : 1000),
    staleTime: 0,
    gcTime: 0,
    retry: 2,
  })
  useEffect(() => {
    if (!task) return
    if (error || data?.status === 'error') {
      toast.error(error?.message || data?.error || data?.message || '备份任务失败')
    } else if (data?.status === 'success') {
      toast.success(data.message || (upload ? '上传成功' : '备份已准备就绪，重启 vnweb 后应用'))
      if (upload) void refreshRemote?.(true)
      else void client.invalidateQueries({ queryKey: backupRestoreStatusQueryKey })
    } else return
    setTask(null)
  }, [task, data, error, upload, client, setTask, refreshRemote])
  return { active: !!task, progress: data ?? null, setTask }
}
