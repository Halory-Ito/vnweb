import { api } from '@/lib/request-utils'

import type {
  LunaTranslatorSettings,
  LunaTranslatorSettingsPatch,
  LunaTranslatorSettingsResponse,
} from '@/types/luna-translator'

export async function getLunaTranslatorSettingsApi(): Promise<LunaTranslatorSettings> {
  const response = await api.request<LunaTranslatorSettingsResponse>({
    method: 'GET',
    url: '/settings/luna-translator',
  })
  return response.data.data
}

export async function updateLunaTranslatorSettingsApi(
  patch: LunaTranslatorSettingsPatch,
): Promise<LunaTranslatorSettingsResponse> {
  const response = await api.request<LunaTranslatorSettingsResponse>({
    method: 'POST',
    url: '/settings/luna-translator',
    data: patch,
  })
  return response.data
}
