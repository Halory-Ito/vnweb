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
import type { UpdateDownloadSourceId, UpdateDownloadState } from '@/lib/server/update-downloader'
import type { LocalResourcesResponse } from '@/types/local-resource'

export type { UpdateDownloadSourceId, UpdateDownloadState }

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

export async function getUpdateDownloadStatusApi(version?: string): Promise<UpdateDownloadState> {
  const response = await api.request<UpdateDownloadState>({
    method: 'GET',
    url: '/settings/about/update/download',
    params: version ? { version } : undefined,
  })
  return response.data
}

export async function startUpdateDownloadApi(data: {
  url: string
  version: string
  sourceId: UpdateDownloadSourceId
  force?: boolean
}): Promise<UpdateDownloadState> {
  const response = await api.request<UpdateDownloadState>({
    method: 'POST',
    url: '/settings/about/update/download',
    data: { action: 'start', ...data },
  })
  return response.data
}

export async function cancelUpdateDownloadApi(): Promise<UpdateDownloadState> {
  const response = await api.request<UpdateDownloadState>({
    method: 'POST',
    url: '/settings/about/update/download',
    data: { action: 'cancel' },
  })
  return response.data
}

export async function revealUpdateInstallerApi(): Promise<void> {
  await api.request({
    method: 'POST',
    url: '/settings/about/update/download',
    data: { action: 'reveal' },
  })
}

export async function launchUpdateInstallerApi(): Promise<void> {
  await api.request({
    method: 'POST',
    url: '/settings/about/update/download',
    data: { action: 'launch' },
  })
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
