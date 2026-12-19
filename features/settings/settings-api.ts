import { api } from '@/lib/request-utils'

type VideoToolsStatus = {
  hasFiles: boolean
  supported: boolean
  versions: string | null
  customMirror: boolean
  removing: boolean
  progress: { stage: string; downloaded: number; total: number } | null
}

export function uninstallVideoToolsApi() {
  return api.request<VideoToolsStatus>({
    method: 'POST',
    url: '/settings/platform/video-tools',
    data: { action: 'uninstall' },
  })
}

export function getVideoToolsApi() {
  return api.request<VideoToolsStatus>({ method: 'GET', url: '/settings/platform/video-tools' })
}

export function installVideoToolsApi(source: string) {
  return api.request<VideoToolsStatus>({
    method: 'POST',
    url: '/settings/platform/video-tools',
    data: { action: 'install', source },
  })
}

export function probeVideoApi(url: string) {
  return api.request<{ result: Record<string, unknown> }>({
    method: 'POST',
    url: '/settings/platform/video-tools',
    data: { action: 'probe', url },
  })
}

import type { ProjectUpdate } from './lib/project-update'
import type { LocalResourcesResponse } from '@/types/local-resource'

export type {
  LocalResourceItem,
  LocalResourceSummary,
  LocalResourcesResponse,
  ResourceCategory,
  ResourceCategorySummary,
} from '@/types/local-resource'

export type DeleteLocalResourcesResult = {
  deleted: string[]
  failed: Array<{ path: string; reason: string }>
  freedBytes?: number
}

export async function checkProjectUpdateApi(): Promise<ProjectUpdate> {
  const response = await api.request<ProjectUpdate>({
    method: 'GET',
    url: '/settings/about/update',
  })
  return response.data
}

export async function getLocalResourcesApi(): Promise<Omit<LocalResourcesResponse, 'items'>> {
  const response = await api.request<{ data: Omit<LocalResourcesResponse, 'items'> }>({
    params: { summary: 1 },
    method: 'GET',
    url: '/settings/data',
  })
  return response.data.data
}

export async function deleteLocalResourcesApi(
  paths: string[],
): Promise<DeleteLocalResourcesResult> {
  const response = await api.request<{ data: DeleteLocalResourcesResult }>({
    method: 'DELETE',
    url: '/settings/data',
    data: { paths },
  })
  return response.data.data
}

export async function cleanupUnusedResourcesApi(): Promise<DeleteLocalResourcesResult> {
  const response = await api.request<{ data: DeleteLocalResourcesResult }>({
    method: 'DELETE',
    url: '/settings/data',
    data: { mode: 'unused' },
  })
  return response.data.data
}

export {
  getPlatformVisibilityApi,
  savePlatformVisibilityApi,
} from '@/lib/settings/platform-visibility'

export {
  getAppSettingsApi,
  resetAppIconApi,
  updateAppSettingsApi,
  uploadAppIconApi,
  type AppSettings,
  type AppSettingsPatch,
  type AppSettingsResponse,
} from '@/lib/settings/app-settings'
