import { api } from '@/lib/request-utils'

export const selectExeFile = async (title = '选择可执行文件') => {
  const response = await api.request<{ data: { filePath: string } }>({
    method: 'post',
    url: '/system/select-file',
    data: {
      filter: '可执行文件 (*.exe)|*.exe|所有文件 (*.*)|*.*',
      title,
    },
  })
  return response.data.data.filePath
}

export const selectJsonFile = async (title = '选择 Magpie 配置文件') => {
  const response = await api.request<{ data: { filePath: string } }>({
    method: 'post',
    url: '/system/select-file',
    data: {
      filter: 'JSON 配置文件 (*.json)|*.json|所有文件 (*.*)|*.*',
      title,
    },
  })
  return response.data.data.filePath
}

export const selectDirectory = async (title?: string) => {
  const response = await api.request<{ data: { directory: string } }>({
    method: 'post',
    url: '/system/select-directory',
    data: title ? { title } : undefined,
  })
  return response.data.data.directory
}
