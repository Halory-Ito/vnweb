import { api } from '@/lib/request-utils'

import type { LaunchTool, LaunchToolChange } from '@/types'
export async function getLaunchToolsApi() {
  const response = await api.request<{ data: LaunchTool[] }>({
    method: 'GET',
    url: '/settings/launch-tools',
  })
  return response.data.data
}
export async function updateLaunchToolsApi(data: LaunchToolChange) {
  const response = await api.request<{ data: LaunchTool[] }>({
    method: 'POST',
    url: '/settings/launch-tools',
    data,
  })
  return response.data.data
}
