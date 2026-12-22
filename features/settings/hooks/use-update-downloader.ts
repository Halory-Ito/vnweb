'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { toast } from 'sonner'

import {
  cancelUpdateDownloadApi,
  getUpdateDownloadStatusApi,
  launchUpdateInstallerApi,
  startUpdateDownloadApi,
} from '../settings-api'

const DOWNLOAD_QUERY_KEY = ['settings', 'project-update-download'] as const

function extractErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError<{ error?: unknown }>(error) && typeof error.response?.data?.error === 'string') {
    return error.response.data.error
  }
  return fallback
}

export function useUpdateDownloader(version: string, downloadUrl: string, enabled = true) {
  const client = useQueryClient()

  const statusQuery = useQuery({
    queryKey: [...DOWNLOAD_QUERY_KEY, version],
    queryFn: () => getUpdateDownloadStatusApi(version),
    enabled: enabled && Boolean(version),
    refetchInterval: (query) => (query.state.data?.status === 'downloading' ? 400 : false),
  })

  const state = statusQuery.data
  const syncState = (next: Awaited<ReturnType<typeof getUpdateDownloadStatusApi>>) => {
    client.setQueryData([...DOWNLOAD_QUERY_KEY, version], next)
  }

  const startMutation = useMutation({
    mutationFn: (force?: boolean) =>
      startUpdateDownloadApi({ url: downloadUrl, version, sourceId: 'auto', force }),
    onSuccess: syncState,
    onError: (error) => toast.error(extractErrorMessage(error, '启动下载失败')),
  })

  const cancelMutation = useMutation({
    mutationFn: cancelUpdateDownloadApi,
    onSuccess: syncState,
    onError: (error) => toast.error(extractErrorMessage(error, '取消下载失败')),
  })

  const launchMutation = useMutation({
    mutationFn: launchUpdateInstallerApi,
  })

  const isSameVersion = !state?.version || state.version === version
  const isDownloading = state?.status === 'downloading'
  const isCompleted = isSameVersion && state?.status === 'completed'
  const percent =
    state && state.total > 0
      ? Math.min(100, Math.floor((state.downloaded * 100) / state.total))
      : isCompleted
        ? 100
        : 0

  const saveToBrowser = () => {
    const link = document.createElement('a')
    link.href = '/api/settings/about/update/download?file=1'
    link.download = state?.fileName ?? ''
    link.click()
  }

  return {
    state,
    isDownloading,
    isCompleted,
    percent,
    isStarting: startMutation.isPending,
    isCancelling: cancelMutation.isPending,
    isLaunching: launchMutation.isPending,
    start: (force = false) => startMutation.mutate(force),
    cancel: () => cancelMutation.mutate(),
    launchAsync: () => launchMutation.mutateAsync(),
    saveToBrowser,
  }
}
