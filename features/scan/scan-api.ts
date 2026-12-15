import { api } from '@/lib/request-utils'

import type {
  ScanCorrection,
  ScanErrorItem,
  ScanImportResult,
  ScanGlobalSettings,
  ScannerFormValues,
  ScannerItem,
  StartScanResult,
  SubdirListResponse,
} from './types'

export async function getScannerListApi(): Promise<{
  scanners: ScannerItem[]
  totalGameCount: number
}> {
  const response = await api.request<{
    data: ScannerItem[]
    meta?: { totalGameCount?: number }
  }>({
    method: 'GET',
    url: '/scan/scanner',
  })

  return {
    scanners: response.data.data,
    totalGameCount: response.data.meta?.totalGameCount ?? 0,
  }
}

export async function createScannerApi(payload: ScannerFormValues): Promise<ScannerItem> {
  const response = await api.request<{ data: ScannerItem }>({
    method: 'POST',
    url: '/scan/scanner',
    data: payload,
  })
  return response.data.data
}

export async function updateScannerApi(
  id: number,
  payload: ScannerFormValues,
): Promise<ScannerItem> {
  const response = await api.request<{ data: ScannerItem }>({
    method: 'PATCH',
    url: `/scan/scanner/${id}`,
    data: payload,
  })
  return response.data.data
}

export async function deleteScannerApi(id: number): Promise<{ deleted: boolean; id: number }> {
  const response = await api.request<{ data: { deleted: boolean; id: number } }>({
    method: 'DELETE',
    url: `/scan/scanner/${id}`,
  })
  return response.data.data
}

export async function startScannerApi(
  id: number,
  payload?: { selectedPaths?: string[]; folder?: string; correction?: ScanCorrection },
): Promise<StartScanResult> {
  const response = await api.request<{ data: StartScanResult }>({
    method: 'POST',
    url: `/scan/scanner/${id}/start`,
    data: payload,
  })
  return response.data.data
}

export async function stopScannerApi(
  id: number,
): Promise<{ success: boolean; stopped: boolean; message: string }> {
  const response = await api.request<{
    data: { success: boolean; stopped: boolean; message: string }
  }>({
    method: 'POST',
    url: `/scan/scanner/${id}/stop`,
  })
  return response.data.data
}

export async function getScannerSubdirsApi(
  id: number,
  folder?: string,
): Promise<SubdirListResponse> {
  const response = await api.request<{ data: SubdirListResponse }>({
    method: 'GET',
    url: `/scan/scanner/${id}/subdirs`,
    params: { folder },
  })
  return response.data.data
}

export async function getScanErrorsApi(): Promise<ScanErrorItem[]> {
  const response = await api.request<{ data: ScanErrorItem[] }>({
    method: 'GET',
    url: '/scan/error',
  })
  return response.data.data
}

export async function deleteScanErrorApi(id?: number): Promise<{ deleted: boolean }> {
  const response = await api.request<{ data: { deleted: boolean } }>({
    method: 'DELETE',
    url: id !== undefined ? `/scan/error?id=${id}` : '/scan/error',
  })
  return response.data.data
}

export async function getScanSettingsApi(): Promise<ScanGlobalSettings> {
  const response = await api.request<{ data: ScanGlobalSettings }>({
    method: 'GET',
    url: '/scan/settings',
  })
  return response.data.data
}

export async function updateScanSettingsApi(
  payload: ScanGlobalSettings,
): Promise<ScanGlobalSettings> {
  const response = await api.request<{ data: ScanGlobalSettings }>({
    method: 'PUT',
    url: '/scan/settings',
    data: payload,
  })
  return response.data.data
}

export async function importScanApi(ids: string[]) {
  const response = await api.request<{ data: ScanImportResult }>({
    method: 'POST',
    url: '/scan/import',
    data: { action: 'confirm', ids },
  })
  return response.data.data
}
export async function discardScanApi(ids: string[]) {
  if (!ids.length) return
  await api.request({ method: 'POST', url: '/scan/import', data: { action: 'discard', ids } })
}
