import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { createContext, useState } from 'react'

import { defaults } from '../lib/danmaku'
import { getPvDanmaku } from '../pv-api'

export const DanmakuContext = createContext<ReturnType<typeof useDanmaku> | null>(null)
export function useDanmaku(url: string) {
  const [enabled, toggle] = useState(false)
  const [options, setOptions] = useState(defaults)
  const query = useQuery({
    queryKey: ['pv-danmaku', url],
    queryFn: ({ signal }) => getPvDanmaku(url, signal),
    enabled: !!url,
    staleTime: 300000,
    retry: false,
    refetchOnWindowFocus: false,
  })
  const status = isAxiosError(query.error) ? query.error.response?.status : 0
  const message =
    !enabled || query.isLoading
      ? ''
      : status === 413
        ? '弹幕文件超过 16 MB'
        : status === 409
          ? '请先安装视频解析工具'
          : query.isError
            ? '弹幕加载失败'
            : !query.data?.length
              ? url.includes('youtube.com')
                ? '暂无聊天回放'
                : '暂无弹幕'
              : ''
  return {
    enabled,
    toggle,
    options,
    setOptions,
    loading: enabled && query.isLoading,
    message,
    items: enabled ? query.data : undefined,
    retry: query.isError ? () => void query.refetch() : undefined,
  }
}
