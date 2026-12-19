import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useState } from 'react'

import {
  getVideoToolsApi,
  installVideoToolsApi,
  probeVideoApi,
  uninstallVideoToolsApi,
} from '../settings-api'

const queryKey = ['video-tools'] as const
export function useVideoTools() {
  const [source, setSource] = useState('mirror')
  const [url, setUrl] = useState('')
  const client = useQueryClient()
  const probe = useMutation({ mutationFn: probeVideoApi, gcTime: 0 })
  const refresh = () => client.invalidateQueries({ queryKey })
  const install = useMutation({
    mutationFn: installVideoToolsApi,
    onSettled: refresh,
  })
  const uninstall = useMutation({
    mutationFn: uninstallVideoToolsApi,
    onMutate: () => probe.reset(),
    onSuccess: () => setUrl(''),
    onSettled: refresh,
  })
  const status = useQuery({
    queryKey,
    queryFn: async () => (await getVideoToolsApi()).data,
    refetchInterval: (query) =>
      install.isPending || query.state.data?.progress || query.state.data?.removing ? 500 : false,
  })
  const progress = status.data?.progress
  const percent = progress ? Math.floor((progress.downloaded * 100) / progress.total) : 0
  const removing = uninstall.isPending || status.data?.removing
  const error = install.error ?? uninstall.error ?? probe.error
  return {
    uninstall,
    removing,
    progress,
    percent,
    status,
    source,
    setSource,
    install,
    url,
    setUrl,
    probe,
    message: error && ((isAxiosError(error) && error.response?.data?.error) || '请求失败，请重试'),
  }
}
