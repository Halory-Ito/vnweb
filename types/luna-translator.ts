export type LunaTranslatorSettings = {
  enabled: boolean
  exePath: string
}

export type LunaTranslatorSettingsPatch = Partial<LunaTranslatorSettings>

export type LunaTranslatorSettingsResponse = {
  data: LunaTranslatorSettings
}

export type LunaTranslatorLaunchStatus =
  | 'launched'
  | 'already_running'
  | 'disabled'
  | 'unconfigured'
  | 'skipped'
  | 'failed'

export type LunaTranslatorLaunchResult = {
  status: LunaTranslatorLaunchStatus
  warning?: string
}
