'use client'

import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useEffect, useRef } from 'react'
import { toast } from 'sonner'

import { checkProjectUpdateApi } from '../settings-api'
import { useUpdateDownloader } from './use-update-downloader'
import { isDesktopRuntime, quitDesktopApp } from '@/lib/desktop-window'

const PROJECT_UPDATE_QUERY_KEY = ['settings', 'project-update'] as const

export type ProjectUpdatePhase =
  | 'idle'
  | 'checking'
  | 'current'
  | 'available'
  | 'downloading'
  | 'ready'
  | 'installing'

function getUpdateErrorMessage(error: unknown): string {
  if (isAxiosError<{ error?: unknown }>(error) && typeof error.response?.data?.error === 'string') {
    return error.response.data.error
  }
  return '检查更新失败，请重试'
}

export function useProjectUpdate() {
  const query = useQuery({
    queryKey: PROJECT_UPDATE_QUERY_KEY,
    queryFn: checkProjectUpdateApi,
    enabled: false,
    retry: false,
    staleTime: 2 * 60 * 1000,
  })

  const release = query.data?.status === 'available' ? query.data : null
  const version = release?.version ?? ''
  const downloadUrl = release?.downloadUrl ?? ''
  const downloader = useUpdateDownloader(version, downloadUrl, Boolean(release && downloadUrl))
  const lastErrorRef = useRef<string | null>(null)

  useEffect(() => {
    const errText = downloader.state?.status === 'error' ? downloader.state.error : null
    if (errText && errText !== lastErrorRef.current) {
      lastErrorRef.current = errText
      toast.error(errText)
    }
    if (!errText) lastErrorRef.current = null
  }, [downloader.state?.status, downloader.state?.error])

  let phase: ProjectUpdatePhase = 'idle'
  if (query.isFetching) {
    phase = 'checking'
  } else if (downloader.isLaunching) {
    phase = 'installing'
  } else if (release && downloadUrl && downloader.isCompleted) {
    phase = 'ready'
  } else if (release && downloadUrl && (downloader.isDownloading || downloader.isStarting)) {
    phase = 'downloading'
  } else if (release && downloadUrl) {
    phase = 'available'
  } else if (query.data?.status === 'current') {
    phase = 'current'
  }

  const check = async () => {
    const result = await query.refetch()
    if (result.isError) {
      toast.error(getUpdateErrorMessage(result.error))
      return
    }
    if (result.data?.status === 'unpublished') {
      toast.info('暂无公开发布版本')
    } else if (result.data?.status === 'unknown') {
      toast.error('无法比较当前版本与最新发布')
    } else if (result.data?.status === 'available' && !result.data.downloadUrl) {
      toast.error('最新版本未提供安装包')
    }
  }

  const install = async () => {
    if (!downloader.state?.isWindows) {
      downloader.saveToBrowser()
      return
    }
    try {
      await downloader.launchAsync()
      if (isDesktopRuntime()) {
        await quitDesktopApp()
      }
    } catch {
      // 远端浏览器访问无本机权限时回退为浏览器下载安装包
      downloader.saveToBrowser()
    }
  }

  const onAction = () => {
    if (phase === 'idle' || phase === 'current') {
      void check()
    } else if (phase === 'available') {
      downloader.start(false)
    } else if (phase === 'ready') {
      void install()
    }
  }

  return {
    phase,
    percent: downloader.percent,
    hasTotal: (downloader.state?.total ?? 0) > 0,
    onAction,
  }
}
