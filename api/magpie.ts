import { api } from '@/lib/request-utils'

import type { MagpieSettings, MagpieSettingsPatch, MagpieSettingsResponse } from '@/types/magpie'

export async function getMagpieSettingsApi(): Promise<MagpieSettings> {
  const response = await api.request<MagpieSettingsResponse>({
    method: 'GET',
    url: '/settings/magpie',
  })
  return response.data.data
}

export async function updateMagpieSettingsApi(
  patch: MagpieSettingsPatch,
): Promise<MagpieSettingsResponse> {
  const response = await api.request<MagpieSettingsResponse>({
    method: 'POST',
    url: '/settings/magpie',
    data: patch,
  })
  return response.data
}
