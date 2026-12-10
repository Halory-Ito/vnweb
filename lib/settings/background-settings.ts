import { api } from '@/lib/request-utils'

export type BackgroundTransitionStyle =
  | 'none'
  | 'center-fade'
  | 'cross-fade'
  | 'slide-up'
  | 'zoom-fade'

export type DeviceType = 'pc' | 'mobile'

export type TimelineBackgroundMode = 'season' | 'game' | 'default'

export type TimelineSeason = 'spring' | 'summer' | 'autumn' | 'winter'

export type TimelineSeasonBackgrounds = Record<TimelineSeason, string>

export type BackgroundUploadTarget = DeviceType | `season-${TimelineSeason}`

export type BackgroundSettings = {
  customBackgroundEnabled: boolean
  customBackgroundImage: string
  customBackgroundImagePc: string
  customBackgroundImageMobile: string
  timelineBackgroundMode: TimelineBackgroundMode
  timelineSeasonBackgrounds: TimelineSeasonBackgrounds
  lastGameBackgroundImage: string
  transitionStyle: BackgroundTransitionStyle
  transitionDurationMs: number
}

export const BACKGROUND_SETTINGS_STORAGE_KEY = 'vnweb:background-settings'
export const BACKGROUND_SETTINGS_EVENT = 'vnweb:background-settings-changed'

export const DEFAULT_LAST_GAME_BACKGROUND_IMAGE = '/bg.png'
export const DEFAULT_BACKGROUND_TRANSITION_STYLE: BackgroundTransitionStyle = 'center-fade'
export const DEFAULT_BACKGROUND_TRANSITION_DURATION_MS = 420
export const DEFAULT_TIMELINE_BACKGROUND_MODE: TimelineBackgroundMode = 'season'

export const DEFAULT_TIMELINE_SEASON_BACKGROUNDS: TimelineSeasonBackgrounds = {
  spring: '',
  summer: '',
  autumn: '',
  winter: '',
}

export const TIMELINE_BACKGROUND_MODE_OPTIONS: Array<{
  value: TimelineBackgroundMode
  label: string
}> = [
  { value: 'season', label: '四季背景' },
  { value: 'game', label: '游戏背景' },
  { value: 'default', label: '默认背景' },
]

export const TIMELINE_SEASON_OPTIONS: Array<{
  value: TimelineSeason
  label: string
}> = [
  { value: 'spring', label: '春季' },
  { value: 'summer', label: '夏季' },
  { value: 'autumn', label: '秋季' },
  { value: 'winter', label: '冬季' },
]

const TIMELINE_BACKGROUND_MODE_SET = new Set<TimelineBackgroundMode>(
  TIMELINE_BACKGROUND_MODE_OPTIONS.map((item) => item.value),
)

export const BACKGROUND_TRANSITION_STYLE_OPTIONS: Array<{
  value: BackgroundTransitionStyle
  label: string
}> = [
  { value: 'center-fade', label: '中心渐入渐出' },
  { value: 'cross-fade', label: '淡入淡出' },
  { value: 'slide-up', label: '上移淡入' },
  { value: 'zoom-fade', label: '缩放淡入' },
  { value: 'none', label: '无动画' },
]

const TRANSITION_STYLE_SET = new Set<BackgroundTransitionStyle>(
  BACKGROUND_TRANSITION_STYLE_OPTIONS.map((item) => item.value),
)

export const DEFAULT_BACKGROUND_SETTINGS: BackgroundSettings = {
  customBackgroundEnabled: true,
  customBackgroundImage: '',
  customBackgroundImagePc: '',
  customBackgroundImageMobile: '',
  timelineBackgroundMode: DEFAULT_TIMELINE_BACKGROUND_MODE,
  timelineSeasonBackgrounds: { ...DEFAULT_TIMELINE_SEASON_BACKGROUNDS },
  lastGameBackgroundImage: DEFAULT_LAST_GAME_BACKGROUND_IMAGE,
  transitionStyle: DEFAULT_BACKGROUND_TRANSITION_STYLE,
  transitionDurationMs: DEFAULT_BACKGROUND_TRANSITION_DURATION_MS,
}

export type BackgroundConfigApiData = {
  custom: {
    active: boolean
    path: {
      pc: string
      mobile: string
    }
  }
  timeline: {
    mode: TimelineBackgroundMode
    seasons: TimelineSeasonBackgrounds
  }
  transitionStyle: BackgroundTransitionStyle
  transitionDurationMs: number
}

export type BackgroundConfigPatch = {
  custom?: {
    active?: boolean
    path?: {
      pc?: string
      mobile?: string
    }
  }
  timeline?: {
    mode?: TimelineBackgroundMode
    seasons?: Partial<TimelineSeasonBackgrounds>
  }
  transitionStyle?: BackgroundTransitionStyle
  transitionDurationMs?: number
}

export async function getBackgroundConfigApi(): Promise<{ data: BackgroundConfigApiData }> {
  const response = await api.request<{ data: BackgroundConfigApiData }>({
    method: 'GET',
    url: '/settings/background',
  })
  return response.data
}

export async function updateBackgroundConfigApi(
  data: BackgroundConfigPatch,
): Promise<{ data: BackgroundConfigApiData }> {
  const response = await api.request<{ data: BackgroundConfigApiData }>({
    method: 'POST',
    url: '/settings/background',
    data,
  })
  return response.data
}

// 获取当前设备类型
export function getDeviceType(): DeviceType {
  if (typeof window === 'undefined') return 'pc'
  return window.innerWidth < 768 ? 'mobile' : 'pc'
}

export function normalizeTimelineSeasonBackgrounds(
  input?: Partial<TimelineSeasonBackgrounds> | null,
): TimelineSeasonBackgrounds {
  return {
    spring: typeof input?.spring === 'string' ? input.spring.trim() : '',
    summer: typeof input?.summer === 'string' ? input.summer.trim() : '',
    autumn: typeof input?.autumn === 'string' ? input.autumn.trim() : '',
    winter: typeof input?.winter === 'string' ? input.winter.trim() : '',
  }
}

export function normalizeBackgroundSettings(
  input: Partial<BackgroundSettings> | BackgroundSettings,
): BackgroundSettings {
  const transitionDurationCandidate = Number(input.transitionDurationMs)

  return {
    customBackgroundEnabled:
      typeof input.customBackgroundEnabled === 'boolean'
        ? input.customBackgroundEnabled
        : DEFAULT_BACKGROUND_SETTINGS.customBackgroundEnabled,
    customBackgroundImage:
      typeof input.customBackgroundImage === 'string' ? input.customBackgroundImage.trim() : '',
    customBackgroundImagePc:
      typeof input.customBackgroundImagePc === 'string' ? input.customBackgroundImagePc.trim() : '',
    customBackgroundImageMobile:
      typeof input.customBackgroundImageMobile === 'string'
        ? input.customBackgroundImageMobile.trim()
        : '',
    timelineBackgroundMode:
      typeof input.timelineBackgroundMode === 'string' &&
      TIMELINE_BACKGROUND_MODE_SET.has(input.timelineBackgroundMode as TimelineBackgroundMode)
        ? (input.timelineBackgroundMode as TimelineBackgroundMode)
        : DEFAULT_TIMELINE_BACKGROUND_MODE,
    timelineSeasonBackgrounds: normalizeTimelineSeasonBackgrounds(input.timelineSeasonBackgrounds),
    lastGameBackgroundImage:
      typeof input.lastGameBackgroundImage === 'string' &&
      input.lastGameBackgroundImage.trim().length > 0
        ? input.lastGameBackgroundImage.trim()
        : DEFAULT_LAST_GAME_BACKGROUND_IMAGE,
    transitionStyle:
      typeof input.transitionStyle === 'string' &&
      TRANSITION_STYLE_SET.has(input.transitionStyle as BackgroundTransitionStyle)
        ? (input.transitionStyle as BackgroundTransitionStyle)
        : DEFAULT_BACKGROUND_TRANSITION_STYLE,
    transitionDurationMs:
      Number.isFinite(transitionDurationCandidate) && transitionDurationCandidate >= 0
        ? Math.min(3000, Math.max(0, Math.round(transitionDurationCandidate)))
        : DEFAULT_BACKGROUND_TRANSITION_DURATION_MS,
  }
}

// 获取当前设备对应的自定义背景图片
export function getCurrentDeviceBackgroundImage(settings: BackgroundSettings): string {
  const device = getDeviceType()
  return device === 'mobile'
    ? settings.customBackgroundImageMobile
    : settings.customBackgroundImagePc
}

export function getDefaultBackgroundImage(settings: BackgroundSettings): string {
  const deviceCustom = getCurrentDeviceBackgroundImage(settings)
  if (settings.customBackgroundEnabled && deviceCustom) {
    return deviceCustom
  }
  return settings.lastGameBackgroundImage
}

export function mergeBackgroundConfigData(
  local: BackgroundSettings,
  remote: BackgroundConfigApiData,
): BackgroundSettings {
  return normalizeBackgroundSettings({
    ...local,
    customBackgroundEnabled: remote.custom.active,
    customBackgroundImagePc: remote.custom.path.pc,
    customBackgroundImageMobile: remote.custom.path.mobile,
    timelineBackgroundMode: remote.timeline?.mode ?? local.timelineBackgroundMode,
    timelineSeasonBackgrounds: remote.timeline?.seasons ?? local.timelineSeasonBackgrounds,
    transitionStyle: remote.transitionStyle,
    transitionDurationMs: remote.transitionDurationMs,
  })
}

export function readBackgroundSettings(): BackgroundSettings {
  if (typeof window === 'undefined') {
    return DEFAULT_BACKGROUND_SETTINGS
  }

  const raw = window.localStorage.getItem(BACKGROUND_SETTINGS_STORAGE_KEY)
  if (!raw) {
    return DEFAULT_BACKGROUND_SETTINGS
  }

  try {
    const parsed = JSON.parse(raw) as Partial<BackgroundSettings>
    return normalizeBackgroundSettings(parsed)
  } catch {
    return DEFAULT_BACKGROUND_SETTINGS
  }
}

export function writeBackgroundSettings(settings: BackgroundSettings) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(
    BACKGROUND_SETTINGS_STORAGE_KEY,
    JSON.stringify(normalizeBackgroundSettings(settings)),
  )
}

export function notifyBackgroundSettingsChanged() {
  if (typeof window === 'undefined') {
    return
  }

  window.dispatchEvent(new Event(BACKGROUND_SETTINGS_EVENT))
}

export function updateLastGameBackground(image: string) {
  const normalizedImage = image.trim()
  if (!normalizedImage) {
    return
  }

  const current = readBackgroundSettings()
  const next = normalizeBackgroundSettings({
    ...current,
    lastGameBackgroundImage: normalizedImage,
  })
  writeBackgroundSettings(next)
  notifyBackgroundSettingsChanged()
}
