import { hasControlCharacters } from '@/lib/settings/app-settings'

import type {
  GameMagpieConfig,
  GameMagpieLaunchMode,
  GameMagpieProfileMode,
  MagpieAutoScale,
  MagpieCaptureMethod,
  MagpieCropping,
  MagpieCursorInterpolationMode,
  MagpieCursorScaling,
  MagpieEffectInfo,
  MagpieEffectParamDesc,
  MagpieEffectScalingType,
  MagpieInitialWindowedScaleFactor,
  MagpieMultiMonitorUsage,
  MagpieProfileConfig,
  MagpieProfilePreset,
  MagpieScalingModeEffect,
  MagpieScalingModeItem,
  MagpieSettings,
} from '@/types/magpie'

export type {
  DetectedWindowItem,
  GameMagpieConfig,
  GameMagpieLaunchMode,
  GameMagpieProfileMode,
  MagpieAutoScale,
  MagpieCaptureMethod,
  MagpieConfigAppProfile,
  MagpieConfigFileMode,
  MagpieConfigMutationPayload,
  MagpieConfigMutationResult,
  MagpieConfigSnapshot,
  MagpieCropping,
  MagpieCursorInterpolationMode,
  MagpieCursorScaling,
  MagpieEffectInfo,
  MagpieEffectParamDesc,
  MagpieEffectScalingType,
  MagpieEffectsResult,
  MagpieGameBindingItem,
  MagpieInitialWindowedScaleFactor,
  MagpieLaunchResult,
  MagpieLaunchStatus,
  MagpieMultiMonitorUsage,
  MagpiePresetBindingsUpdatePayload,
  MagpieProfileConfig,
  MagpieProfilePreset,
  MagpieScalingModeEffect,
  MagpieScalingModeItem,
  MagpieSettings,
  MagpieSettingsPatch,
  MagpieSettingsResponse,
  MagpieSyncSummary,
} from '@/types/magpie'

export const MAGPIE_EFFECT_SCALING_TYPE_OPTIONS: Array<{
  value: MagpieEffectScalingType
  label: string
}> = [
  { value: 0, label: '倍率' },
  { value: 1, label: '适应' },
  { value: 2, label: '绝对' },
  { value: 3, label: '充满' },
]

export const DEFAULT_MAGPIE_SCALING_MODES: MagpieScalingModeItem[] = [
  {
    index: 0,
    name: 'Lanczos',
    effectsCount: 1,
    effects: [{ name: 'Lanczos', scalingType: 1, scale: { x: 1, y: 1 }, parameters: {} }],
  },
  {
    index: 1,
    name: 'FSR',
    effectsCount: 2,
    effects: [
      { name: 'FSR\\FSR_EASU', scalingType: 1, scale: { x: 1, y: 1 }, parameters: {} },
      {
        name: 'FSR\\FSR_RCAS',
        scalingType: 0,
        scale: { x: 1, y: 1 },
        parameters: { sharpness: 0.87 },
      },
    ],
  },
  {
    index: 2,
    name: 'FSRCNNX',
    effectsCount: 1,
    effects: [{ name: 'FSRCNNX\\FSRCNNX', scalingType: 0, scale: { x: 1, y: 1 }, parameters: {} }],
  },
  {
    index: 3,
    name: 'CuNNy',
    effectsCount: 1,
    effects: [
      { name: 'CuNNy2\\CuNNy-4x12-NVL', scalingType: 0, scale: { x: 1, y: 1 }, parameters: {} },
    ],
  },
  {
    index: 4,
    name: 'Anime4K',
    effectsCount: 1,
    effects: [
      {
        name: 'Anime4K\\Anime4K_Upscale_Denoise_L',
        scalingType: 0,
        scale: { x: 1, y: 1 },
        parameters: {},
      },
    ],
  },
  {
    index: 5,
    name: 'CRT-Geom',
    effectsCount: 1,
    effects: [
      {
        name: 'CRT\\CRT_Geom',
        scalingType: 1,
        scale: { x: 1, y: 1 },
        parameters: {
          curvature: 0,
          cornerSize: 0.001,
          CRTGamma: 1.5,
          monitorGamma: 2.2,
          interlace: 0,
        },
      },
    ],
  },
  {
    index: 6,
    name: 'Integer Scale 2x',
    effectsCount: 1,
    effects: [{ name: 'Nearest', scalingType: 0, scale: { x: 2, y: 2 }, parameters: {} }],
  },
]

export const DEFAULT_MAGPIE_PROFILE_CONFIG: MagpieProfileConfig = {
  scalingMode: 0,
  autoScale: 0,
  captureMethod: 0,
  multiMonitorUsage: 0,
  initialWindowedScaleFactor: 0,
  customInitialWindowedScaleFactor: 1.25,
  frameRateLimiterEnabled: false,
  maxFrameRate: 60,
  is3DGameMode: false,
  captureTitleBar: false,
  adjustCursorSpeed: true,
  disableDirectFlip: false,
  cursorScaling: 2,
  customCursorScaling: 1,
  cursorInterpolationMode: 0,
  autoHideCursorEnabled: false,
  autoHideCursorDelay: 3,
  croppingEnabled: false,
  cropping: {
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  },
  launchParameters: '',
}

export const DEFAULT_MAGPIE_SETTINGS: MagpieSettings = {
  enabled: false,
  exePath: '',
  configPath: '',
  defaultPresetId: '',
  presets: [],
}

export const DEFAULT_GAME_MAGPIE_CONFIG: GameMagpieConfig = {
  launchMode: 'follow_global',
  profileMode: 'inherit',
  presetId: '',
  customProfile: null,
  classNameRule: '',
}

export const MAGPIE_AUTO_SCALE_OPTIONS: Array<{ value: MagpieAutoScale; label: string }> = [
  { value: 0, label: '关闭' },
  { value: 1, label: '自动全屏缩放' },
  { value: 2, label: '自动窗口化缩放' },
]

export const MAGPIE_CAPTURE_METHOD_OPTIONS: Array<{ value: MagpieCaptureMethod; label: string }> = [
  { value: 0, label: 'Graphics Capture' },
  { value: 1, label: 'Desktop Duplication' },
  { value: 2, label: 'GDI' },
  { value: 3, label: 'DwmSharedSurface' },
]

export const MAGPIE_MULTI_MONITOR_OPTIONS: Array<{
  value: MagpieMultiMonitorUsage
  label: string
}> = [
  { value: 0, label: '最近显示器' },
  { value: 1, label: '相交显示器' },
  { value: 2, label: '所有显示器' },
]

export const MAGPIE_WINDOWED_SCALE_OPTIONS: Array<{
  value: MagpieInitialWindowedScaleFactor
  label: string
}> = [
  { value: 0, label: '自动' },
  { value: 1, label: '1.25x' },
  { value: 2, label: '1.5x' },
  { value: 3, label: '1.75x' },
  { value: 4, label: '2x' },
  { value: 5, label: '3x' },
  { value: 6, label: '自定义' },
]

export const MAGPIE_CURSOR_SCALING_OPTIONS: Array<{ value: MagpieCursorScaling; label: string }> = [
  { value: 0, label: '0.5x' },
  { value: 1, label: '0.75x' },
  { value: 2, label: '不缩放' },
  { value: 3, label: '1.25x' },
  { value: 4, label: '1.5x' },
  { value: 5, label: '2x' },
  { value: 6, label: '与源窗口相同' },
  { value: 7, label: '自定义' },
]

export const MAGPIE_CURSOR_INTERPOLATION_OPTIONS: Array<{
  value: MagpieCursorInterpolationMode
  label: string
}> = [
  { value: 0, label: '最近邻' },
  { value: 1, label: '双线性' },
]

export const GAME_MAGPIE_LAUNCH_MODE_OPTIONS: Array<{
  value: GameMagpieLaunchMode
  label: string
}> = [
  { value: 'follow_global', label: '跟随全局' },
  { value: 'enabled', label: '开' },
  { value: 'disabled', label: '关' },
]

export const GAME_MAGPIE_PROFILE_MODE_OPTIONS: Array<{
  value: GameMagpieProfileMode
  label: string
}> = [
  { value: 'inherit', label: '使用默认配置' },
  { value: 'preset', label: '复用已有配置' },
  { value: 'custom', label: '单独配置' },
]

export const MAGPIE_ADVANCED_SELECTS = [
  {
    key: 'initialWindowedScaleFactor',
    label: '初始窗口化缩放倍数',
    options: MAGPIE_WINDOWED_SCALE_OPTIONS,
    customAt: 6,
    customKey: 'customInitialWindowedScaleFactor',
    min: 1,
    fb: 1.25,
  },
  {
    key: 'cursorScaling',
    label: '光标缩放',
    options: MAGPIE_CURSOR_SCALING_OPTIONS,
    customAt: 7,
    customKey: 'customCursorScaling',
    min: 0,
    fb: 1,
  },
  {
    key: 'cursorInterpolationMode',
    label: '光标插值算法',
    options: MAGPIE_CURSOR_INTERPOLATION_OPTIONS,
  },
] as const

export const MAGPIE_FLAG_SWITCHES = [
  ['is3DGameMode', '3D 游戏模式'],
  ['captureTitleBar', '捕获标题栏'],
  ['adjustCursorSpeed', '调整光标速度'],
  ['disableDirectFlip', '禁用 DirectFlip'],
] as const

export const MAGPIE_THRESHOLD_FIELDS = [
  ['frameRateLimiterEnabled', 'maxFrameRate', '限制帧率', '最大帧率', '1', 10, 1000],
  ['autoHideCursorEnabled', 'autoHideCursorDelay', '自动隐藏光标', '延迟秒数', '0.1', 0.1, 5],
] as const

export const MAGPIE_CROP_SIDES = [
  ['left', '左'],
  ['top', '上'],
  ['right', '右'],
  ['bottom', '下'],
] as const

export const MAGPIE_CONFIG_FILE_MODE_LABELS = {
  custom: '自定义路径',
  portable: '便携模式',
  localappdata: 'AppData',
  unconfigured: '未定位',
} as const

export function clampMagpieNumber(raw: string, fallback: number, min: number, max: number): number {
  const num = Number(raw)
  return Number.isFinite(num) ? Math.min(max, Math.max(min, num)) : fallback
}

function asRecord(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' && !Array.isArray(input)
    ? (input as Record<string, unknown>)
    : {}
}

function clampInt<T extends number>(value: unknown, min: number, max: number, fallback: T): T {
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) return fallback
  const int = Math.trunc(num)
  if (int < min || int > max) return fallback
  return int as T
}

function clampFloat(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
  precision = 2,
): number {
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) return fallback
  const clamped = Math.min(max, Math.max(min, num))
  const factor = 10 ** precision
  return Math.round(clamped * factor) / factor
}

function normalizeCropping(input: unknown): MagpieCropping {
  const obj = asRecord(input)
  return {
    left: clampFloat(obj.left, 0, 10000, 0),
    top: clampFloat(obj.top, 0, 10000, 0),
    right: clampFloat(obj.right, 0, 10000, 0),
    bottom: clampFloat(obj.bottom, 0, 10000, 0),
  }
}

export function normalizeMagpieProfileConfig(
  input: unknown,
  fallback: MagpieProfileConfig = DEFAULT_MAGPIE_PROFILE_CONFIG,
): MagpieProfileConfig {
  const source = asRecord(input)

  const rawAutoScale = source.autoScale
  let autoScale: MagpieAutoScale = fallback.autoScale
  if (typeof rawAutoScale === 'boolean') {
    autoScale = rawAutoScale ? 1 : 0
  } else {
    autoScale = clampInt<MagpieAutoScale>(rawAutoScale, 0, 2, fallback.autoScale)
  }

  const raw3dMode = source.is3DGameMode !== undefined ? source.is3DGameMode : source['3DGameMode']
  const rawScalingMode =
    typeof source.scalingMode === 'number'
      ? Math.trunc(source.scalingMode)
      : Number(source.scalingMode)
  const scalingMode =
    Number.isFinite(rawScalingMode) && rawScalingMode >= -1 ? rawScalingMode : fallback.scalingMode

  const rawParams =
    typeof source.launchParameters === 'string' && !hasControlCharacters(source.launchParameters)
      ? source.launchParameters.trim()
      : fallback.launchParameters

  return {
    scalingMode,
    autoScale,
    captureMethod: clampInt<MagpieCaptureMethod>(
      source.captureMethod,
      0,
      3,
      fallback.captureMethod,
    ),
    multiMonitorUsage: clampInt<MagpieMultiMonitorUsage>(
      source.multiMonitorUsage,
      0,
      2,
      fallback.multiMonitorUsage,
    ),
    initialWindowedScaleFactor: clampInt<MagpieInitialWindowedScaleFactor>(
      source.initialWindowedScaleFactor,
      0,
      6,
      fallback.initialWindowedScaleFactor,
    ),
    customInitialWindowedScaleFactor: clampFloat(
      source.customInitialWindowedScaleFactor,
      1,
      100,
      fallback.customInitialWindowedScaleFactor,
    ),
    frameRateLimiterEnabled:
      source.frameRateLimiterEnabled !== undefined
        ? Boolean(source.frameRateLimiterEnabled)
        : fallback.frameRateLimiterEnabled,
    maxFrameRate: clampFloat(source.maxFrameRate, 10, 1000, fallback.maxFrameRate, 1),
    is3DGameMode: raw3dMode !== undefined ? Boolean(raw3dMode) : fallback.is3DGameMode,
    captureTitleBar:
      source.captureTitleBar !== undefined
        ? Boolean(source.captureTitleBar)
        : fallback.captureTitleBar,
    adjustCursorSpeed:
      source.adjustCursorSpeed !== undefined
        ? Boolean(source.adjustCursorSpeed)
        : fallback.adjustCursorSpeed,
    disableDirectFlip:
      source.disableDirectFlip !== undefined
        ? Boolean(source.disableDirectFlip)
        : fallback.disableDirectFlip,
    cursorScaling: clampInt<MagpieCursorScaling>(
      source.cursorScaling,
      0,
      7,
      fallback.cursorScaling,
    ),
    customCursorScaling: clampFloat(
      source.customCursorScaling,
      0,
      100,
      fallback.customCursorScaling,
    ),
    cursorInterpolationMode: clampInt<MagpieCursorInterpolationMode>(
      source.cursorInterpolationMode,
      0,
      1,
      fallback.cursorInterpolationMode,
    ),
    autoHideCursorEnabled:
      source.autoHideCursorEnabled !== undefined
        ? Boolean(source.autoHideCursorEnabled)
        : fallback.autoHideCursorEnabled,
    autoHideCursorDelay: clampFloat(
      source.autoHideCursorDelay,
      0.1,
      5,
      fallback.autoHideCursorDelay,
      2,
    ),
    croppingEnabled:
      source.croppingEnabled !== undefined
        ? Boolean(source.croppingEnabled)
        : fallback.croppingEnabled,
    cropping:
      source.cropping !== undefined ? normalizeCropping(source.cropping) : { ...fallback.cropping },
    launchParameters: rawParams,
  }
}

export function normalizeMagpiePreset(input: unknown): MagpieProfilePreset | null {
  const source = asRecord(input)
  const id =
    typeof source.id === 'string' && !hasControlCharacters(source.id) ? source.id.trim() : ''
  const name =
    typeof source.name === 'string' && !hasControlCharacters(source.name) ? source.name.trim() : ''
  if (!id || !name) return null

  const updatedAt =
    typeof source.updatedAt === 'string' && !hasControlCharacters(source.updatedAt)
      ? source.updatedAt.trim()
      : ''

  return {
    id,
    name,
    profile: normalizeMagpieProfileConfig(source.profile),
    updatedAt,
  }
}

export function normalizeMagpieSettings(input: unknown): MagpieSettings {
  const source = asRecord(input)

  const rawExePath =
    typeof source.exePath === 'string' && !hasControlCharacters(source.exePath)
      ? source.exePath.trim()
      : ''

  const rawConfigPath =
    typeof source.configPath === 'string' && !hasControlCharacters(source.configPath)
      ? source.configPath.trim()
      : ''

  const seenIds = new Set<string>()
  const presets: MagpieProfilePreset[] = []
  if (Array.isArray(source.presets)) {
    for (const item of source.presets) {
      const normalized = normalizeMagpiePreset(item)
      if (!normalized || seenIds.has(normalized.id)) continue
      seenIds.add(normalized.id)
      presets.push(normalized)
    }
  }

  const rawDefaultPresetId =
    typeof source.defaultPresetId === 'string' && !hasControlCharacters(source.defaultPresetId)
      ? source.defaultPresetId.trim()
      : ''

  const defaultPresetId = seenIds.has(rawDefaultPresetId) ? rawDefaultPresetId : ''

  return {
    enabled: Boolean(source.enabled),
    exePath: rawExePath,
    configPath: rawConfigPath,
    defaultPresetId,
    presets,
  }
}

export function normalizeGameMagpieConfig(input: unknown): GameMagpieConfig {
  let parsed: unknown = input
  if (typeof input === 'string') {
    const trimmed = input.trim()
    if (!trimmed) {
      return { ...DEFAULT_GAME_MAGPIE_CONFIG }
    }
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      return { ...DEFAULT_GAME_MAGPIE_CONFIG }
    }
  }

  const source = asRecord(parsed)

  const rawLaunchMode = source.launchMode
  const launchMode: GameMagpieLaunchMode =
    rawLaunchMode === 'enabled' || rawLaunchMode === 'disabled' || rawLaunchMode === 'follow_global'
      ? rawLaunchMode
      : 'follow_global'

  const rawProfileMode = source.profileMode
  let profileMode: GameMagpieProfileMode =
    rawProfileMode === 'inherit' || rawProfileMode === 'preset' || rawProfileMode === 'custom'
      ? rawProfileMode
      : 'inherit'

  const presetId =
    typeof source.presetId === 'string' && !hasControlCharacters(source.presetId)
      ? source.presetId.trim()
      : ''

  const classNameRule =
    typeof source.classNameRule === 'string' && !hasControlCharacters(source.classNameRule)
      ? source.classNameRule.trim()
      : ''

  const customProfile =
    source.customProfile &&
    typeof source.customProfile === 'object' &&
    !Array.isArray(source.customProfile)
      ? normalizeMagpieProfileConfig(source.customProfile)
      : null

  if (profileMode === 'preset' && !presetId) {
    profileMode = 'inherit'
  }
  if (profileMode === 'custom' && !customProfile) {
    profileMode = 'inherit'
  }

  return {
    launchMode,
    profileMode,
    presetId,
    customProfile,
    classNameRule,
  }
}

export function isSameMagpieProfileConfig(
  a: MagpieProfileConfig,
  b: MagpieProfileConfig,
  options?: { includeNamedFields?: boolean },
): boolean {
  const baseMatch =
    a.scalingMode === b.scalingMode &&
    a.captureMethod === b.captureMethod &&
    a.multiMonitorUsage === b.multiMonitorUsage &&
    a.initialWindowedScaleFactor === b.initialWindowedScaleFactor &&
    a.customInitialWindowedScaleFactor === b.customInitialWindowedScaleFactor &&
    a.frameRateLimiterEnabled === b.frameRateLimiterEnabled &&
    a.maxFrameRate === b.maxFrameRate &&
    a.is3DGameMode === b.is3DGameMode &&
    a.captureTitleBar === b.captureTitleBar &&
    a.adjustCursorSpeed === b.adjustCursorSpeed &&
    a.disableDirectFlip === b.disableDirectFlip &&
    a.cursorScaling === b.cursorScaling &&
    a.customCursorScaling === b.customCursorScaling &&
    a.cursorInterpolationMode === b.cursorInterpolationMode &&
    a.autoHideCursorEnabled === b.autoHideCursorEnabled &&
    a.autoHideCursorDelay === b.autoHideCursorDelay &&
    a.croppingEnabled === b.croppingEnabled &&
    a.cropping.left === b.cropping.left &&
    a.cropping.top === b.cropping.top &&
    a.cropping.right === b.cropping.right &&
    a.cropping.bottom === b.cropping.bottom

  if (!baseMatch) return false

  if (options?.includeNamedFields) {
    return a.autoScale === b.autoScale && a.launchParameters === b.launchParameters
  }

  return true
}

export function getMagpieScalingModeLabel(
  scalingMode: number,
  scalingModes: MagpieScalingModeItem[] = DEFAULT_MAGPIE_SCALING_MODES,
): string {
  if (scalingMode === -1) return '原样'
  const matched = scalingModes.find((item) => item.index === scalingMode)
  if (matched) return matched.name
  return `模式 #${scalingMode}`
}

export function getMagpieCaptureMethodLabel(captureMethod: MagpieCaptureMethod): string {
  return (
    MAGPIE_CAPTURE_METHOD_OPTIONS.find((item) => item.value === captureMethod)?.label ??
    'Graphics Capture'
  )
}

export function normalizeMagpieScalingModeEffect(input: unknown): MagpieScalingModeEffect | null {
  const source = asRecord(input)
  const rawName =
    typeof source.name === 'string' && !hasControlCharacters(source.name) ? source.name.trim() : ''
  const name = rawName.replace(/\//g, '\\')
  if (!name) return null

  const scalingType = clampInt<MagpieEffectScalingType>(source.scalingType, 0, 3, 0)
  const scaleObj = asRecord(source.scale)
  const rawX = typeof scaleObj.x === 'number' ? scaleObj.x : Number(scaleObj.x)
  const rawY = typeof scaleObj.y === 'number' ? scaleObj.y : Number(scaleObj.y)
  const x = Number.isFinite(rawX) && rawX > 0 ? Math.min(100000, rawX) : 1
  const y = Number.isFinite(rawY) && rawY > 0 ? Math.min(100000, rawY) : 1

  const parameters: Record<string, number> = {}
  const rawParams = asRecord(source.parameters)
  for (const [key, val] of Object.entries(rawParams)) {
    const cleanKey = !hasControlCharacters(key) ? key.trim() : ''
    if (!cleanKey) continue
    const num = typeof val === 'number' ? val : Number(val)
    if (Number.isFinite(num)) {
      parameters[cleanKey] = num
    }
  }

  return {
    name,
    scalingType,
    scale: { x, y },
    parameters,
  }
}

export function normalizeMagpieScalingModeEffects(input: unknown): MagpieScalingModeEffect[] {
  if (!Array.isArray(input)) return []
  const result: MagpieScalingModeEffect[] = []
  for (const item of input) {
    const normalized = normalizeMagpieScalingModeEffect(item)
    if (normalized) result.push(normalized)
  }
  return result
}

export function remapMagpieScalingModeIndex(
  current: number,
  op: { kind: 'delete'; index: number } | { kind: 'swap'; from: number; to: number },
): number {
  if (op.kind === 'delete') {
    if (current === op.index) return -1
    if (current > op.index) return current - 1
    return current
  }
  if (current === op.from) return op.to
  if (current === op.to) return op.from
  return current
}

export function cloneMagpieScalingModeEffects(
  items: MagpieScalingModeEffect[],
): MagpieScalingModeEffect[] {
  return items.map((eff) => ({
    name: eff.name,
    scalingType: eff.scalingType,
    scale: { ...eff.scale },
    parameters: { ...eff.parameters },
  }))
}

export function moveMagpieEffectItem(
  items: MagpieScalingModeEffect[],
  index: number,
  direction: 'up' | 'down',
): MagpieScalingModeEffect[] {
  const targetIdx = direction === 'up' ? index - 1 : index + 1
  if (targetIdx < 0 || targetIdx >= items.length) return items
  const next = [...items]
  const temp = next[index]!
  next[index] = next[targetIdx]!
  next[targetIdx] = temp
  return next
}

export function mergeMagpieEffectParams(
  effectInfo: MagpieEffectInfo | undefined,
  currentParameters: Record<string, number>,
): MagpieEffectParamDesc[] {
  const knownParams: MagpieEffectParamDesc[] = [...(effectInfo?.params ?? [])]
  const knownNames = new Set(knownParams.map((p) => p.name))
  for (const [key, val] of Object.entries(currentParameters)) {
    if (knownNames.has(key)) continue
    knownParams.push({
      name: key,
      label: key,
      type: 'float',
      defaultValue: val,
      minValue: -10000,
      maxValue: 10000,
      step: 0.01,
    })
  }
  return knownParams
}

export function getMagpieEffectShortName(effectName: string): string {
  const normalized = effectName.trim().replace(/\//g, '\\')
  const lastSep = normalized.lastIndexOf('\\')
  return lastSep >= 0 ? normalized.slice(lastSep + 1) : normalized
}

export function isMagpieBoolParam(param: MagpieEffectParamDesc): boolean {
  return param.type === 'int' && param.minValue === 0 && param.maxValue === 1 && param.step === 1
}

export function formatMagpieParamValue(value: number, step: number): string {
  if (!Number.isFinite(value)) return '0'
  if (step >= 1 && Number.isInteger(step)) {
    return String(Math.round(value))
  }
  const stepStr = String(step)
  let decimals = 2
  const expMatch = stepStr.match(/e-(\d+)$/i)
  if (expMatch) {
    decimals = Math.min(6, Number(expMatch[1]))
  } else {
    const dotIdx = stepStr.indexOf('.')
    if (dotIdx >= 0) {
      decimals = Math.min(6, stepStr.length - dotIdx - 1)
    }
  }
  return String(Number(value.toFixed(decimals)))
}

export function reorderMagpieEffectItems(
  items: MagpieScalingModeEffect[],
  fromIndex: number,
  toIndex: number,
): MagpieScalingModeEffect[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return items
  }
  const next = [...items]
  const [moved] = next.splice(fromIndex, 1)
  if (!moved) return items
  next.splice(toIndex, 0, moved)
  return next
}

export function serializeMagpieScalingMode(
  name: string,
  effects: MagpieScalingModeEffect[],
): Record<string, unknown> {
  const out: Record<string, unknown> = { name }
  if (effects.length > 0) {
    out.effects = effects.map((eff) => {
      const item: Record<string, unknown> = { name: eff.name }
      const hasScale =
        eff.scalingType !== 0 ||
        Math.abs(eff.scale.x - 1) > 1e-5 ||
        Math.abs(eff.scale.y - 1) > 1e-5
      if (hasScale) {
        item.scalingType = eff.scalingType
        item.scale = { x: eff.scale.x, y: eff.scale.y }
      }
      if (Object.keys(eff.parameters).length > 0) {
        item.parameters = { ...eff.parameters }
      }
      return item
    })
  }
  return out
}

export function buildMagpieScalingModeExportObject(modes: MagpieScalingModeItem[]): {
  scalingModes: Record<string, unknown>[]
} {
  return {
    scalingModes: modes.map((mode) => serializeMagpieScalingMode(mode.name, mode.effects)),
  }
}

export function parseImportedMagpieScalingModes(
  raw: unknown,
): Array<{ name: string; effects: MagpieScalingModeEffect[] }> {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(asRecord(raw).scalingModes)
      ? (asRecord(raw).scalingModes as unknown[])
      : []

  const result: Array<{ name: string; effects: MagpieScalingModeEffect[] }> = []
  for (const item of list) {
    const obj = asRecord(item)
    const rawName =
      typeof obj.name === 'string' && !hasControlCharacters(obj.name) ? obj.name.trim() : ''
    if (!rawName) continue
    result.push({
      name: rawName,
      effects: normalizeMagpieScalingModeEffects(obj.effects),
    })
  }
  return result
}
