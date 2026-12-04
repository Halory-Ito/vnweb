import { api } from '@/lib/request-utils'

import type { DeviceType } from '@/lib/settings/background-settings'

export async function uploadBackgroundImageApi(device: DeviceType, file: File, name: string) {
  const data = new FormData()
  data.append('file', file)
  data.append('device', device)
  data.append('name', name)

  const response = await api.request<{ data: { path: string } }>({
    method: 'post',
    url: '/settings/background/upload',
    data,
  })
  return response.data.data.path
}
