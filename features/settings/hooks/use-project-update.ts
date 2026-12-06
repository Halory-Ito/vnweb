import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'

import { checkProjectUpdateApi } from '../settings-api'

const PROJECT_UPDATE_QUERY_KEY = ['settings', 'project-update'] as const

const updateStatusLabel = {
  available: '有可用更新',
  current: '暂无可用更新',
  unknown: '无法比较当前版本与最新发布',
  unpublished: '暂无公开发布',
}

function getUpdateErrorMessage(error: unknown): string {
  if (isAxiosError<{ error?: unknown }>(error) && typeof error.response?.data?.error === 'string') {
    return error.response.data.error
  }
  return '检查失败，请重试'
}

export function useProjectUpdate() {
  const { data, error, isError, isFetching, refetch } = useQuery({
    queryKey: PROJECT_UPDATE_QUERY_KEY,
    queryFn: checkProjectUpdateApi,
    enabled: false,
    retry: false,
    staleTime: 2 * 60 * 1000,
  })
  const statusText = isError ? getUpdateErrorMessage(error) : data && updateStatusLabel[data.status]
  const release = data && (data.status === 'available' || data.status === 'unknown') ? data : null

  return {
    isError,
    isPending: isFetching,
    statusText,
    release,
    check: () => {
      void refetch()
    },
  }
}
