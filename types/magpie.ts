export type MagpieAutoScale = 0 | 1 | 2

export type MagpieCaptureMethod = 0 | 1 | 2 | 3

export type MagpieMultiMonitorUsage = 0 | 1 | 2

export type MagpieInitialWindowedScaleFactor = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type MagpieCursorScaling = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7

export type MagpieCursorInterpolationMode = 0 | 1

export type MagpieCropping = {
  left: number
  top: number
  right: number
  bottom: number
}

export type MagpieEffectScalingType = 0 | 1 | 2 | 3

export type MagpieScalingModeEffect = {
  name: string
  scalingType: MagpieEffectScalingType
  scale: {
    x: number
    y: number
  }
  parameters: Record<string, number>
}

export type MagpieEffectParamDesc = {
  name: string
  label: string
  type: 'int' | 'float'
  defaultValue: number
  minValue: number
  maxValue: number
  step: number
}

export type MagpieEffectInfo = {
  name: string
  group: string
  sortName: string
  canScale: boolean
  params: MagpieEffectParamDesc[]
}

export type MagpieEffectsResult = {
  effects: MagpieEffectInfo[]
  source: 'directory' | 'fallback'
  effectsDir: string
}

export type MagpieScalingModeItem = {
  index: number
  name: string
  effectsCount: number
  effects: MagpieScalingModeEffect[]
}

export type MagpieProfileConfig = {
  scalingMode: number
  autoScale: MagpieAutoScale
  captureMethod: MagpieCaptureMethod
  multiMonitorUsage: MagpieMultiMonitorUsage
  initialWindowedScaleFactor: MagpieInitialWindowedScaleFactor
  customInitialWindowedScaleFactor: number
  frameRateLimiterEnabled: boolean
  maxFrameRate: number
  is3DGameMode: boolean
  captureTitleBar: boolean
  adjustCursorSpeed: boolean
  disableDirectFlip: boolean
  cursorScaling: MagpieCursorScaling
  customCursorScaling: number
  cursorInterpolationMode: MagpieCursorInterpolationMode
  autoHideCursorEnabled: boolean
  autoHideCursorDelay: number
  croppingEnabled: boolean
  cropping: MagpieCropping
  launchParameters: string
}

export type MagpieConfigAppProfile = {
  index: number
  name: string
  pathRule: string
  classNameRule: string
  packaged: boolean
  launcherPath: string
  profile: MagpieProfileConfig
}

export type MagpieProfilePreset = {
  id: string
  name: string
  profile: MagpieProfileConfig
  updatedAt: string
}

export type MagpieConfigFileMode = 'custom' | 'portable' | 'localappdata' | 'unconfigured'

export type MagpieConfigSnapshot = {
  configPath: string
  exists: boolean
  mode: MagpieConfigFileMode
  isMagpieRunning: boolean
  scalingModes: MagpieScalingModeItem[]
  defaultProfile: MagpieProfileConfig
  appProfiles: MagpieConfigAppProfile[]
  error?: string
}

export type MagpieSettings = {
  enabled: boolean
  exePath: string
  configPath: string
  defaultPresetId: string
  presets: MagpieProfilePreset[]
}

export type MagpieSettingsPatch = Partial<MagpieSettings>

export type MagpieSyncSummary = {
  synced: boolean
  reloaded: boolean
  updatedDefault: boolean
  updatedAppRulesCount: number
  warning?: string
}

export type MagpieSettingsResponse = {
  data: MagpieSettings
  sync?: MagpieSyncSummary
}

export type MagpieLaunchStatus =
  | 'launched'
  | 'already_running'
  | 'disabled'
  | 'skipped'
  | 'unconfigured'
  | 'failed'

export type MagpieLaunchResult = {
  status: MagpieLaunchStatus
  warning?: string
}

export type GameMagpieLaunchMode = 'follow_global' | 'enabled' | 'disabled'

export type GameMagpieProfileMode = 'inherit' | 'preset' | 'custom'

export type GameMagpieConfig = {
  launchMode: GameMagpieLaunchMode
  profileMode: GameMagpieProfileMode
  presetId: string
  customProfile: MagpieProfileConfig | null
  classNameRule: string
}

export type DetectedWindowItem = {
  hwnd: string
  pid: number
  title: string
  className: string
  exePath: string
}

export type MagpieConfigMutationPayload =
  | {
      action: 'create'
      defaultProfile?: MagpieProfileConfig
      targetMode?: 'portable' | 'localappdata' | 'custom'
    }
  | {
      action: 'apply-default'
      profile: MagpieProfileConfig
    }
  | {
      action: 'upsert-profile'
      name: string
      pathRule: string
      classNameRule: string
      launcherPath?: string
      profile: MagpieProfileConfig
    }
  | {
      action: 'delete-profile'
      appProfileIndex: number
    }
  | {
      action: 'upsert-scaling-mode'
      modeIndex?: number
      name: string
      effects: MagpieScalingModeEffect[]
    }
  | {
      action: 'delete-scaling-mode'
      modeIndex: number
    }
  | {
      action: 'move-scaling-mode'
      modeIndex: number
      direction: 'up' | 'down'
    }
  | {
      action: 'import-scaling-modes'
      modes: Array<{
        name: string
        effects: MagpieScalingModeEffect[]
      }>
    }

export type MagpieConfigMutationResult = {
  snapshot: MagpieConfigSnapshot
  reloaded: boolean
  warning?: string
}

export type MagpieGameBindingItem = {
  gameId: number
  title: string
  originalTitle: string
  aliases: string
  profileMode: GameMagpieProfileMode
  presetId: string
  launchMode: GameMagpieLaunchMode
  hasExePath: boolean
}

export type MagpiePresetBindingsUpdatePayload = {
  presetId: string
  gameIds: number[]
}
