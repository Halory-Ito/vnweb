import { api } from '@/lib/request-utils'

import type { BackgroundUploadTarget } from '@/lib/settings/background-settings'

export async function uploadBackgroundImageApi(
  target: BackgroundUploadTarget,
  file: File,
  name: string,
) {
  const data = new FormData()
  data.append('file', file)
  data.append('target', target)
  data.append('device', target)
  data.append('name', name)

  const response = await api.request<{ data: { path: string } }>({
    method: 'post',
    url: '/settings/background/upload',
    data,
  })
  return response.data.data.path
}
