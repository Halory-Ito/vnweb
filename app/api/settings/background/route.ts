import { NextRequest, NextResponse } from 'next/server'
import fs from 'node:fs/promises'
import path from 'node:path'

import { readConfig, updateConfigSection } from '@/lib/server/config-rw'
import { getAssetsDir } from '@/lib/server/runtime-paths.mjs'

import type {
  BackgroundConfigApiData,
  BackgroundConfigPatch,
  BackgroundTransitionStyle,
  TimelineBackgroundMode,
  TimelineSeason,
} from '@/lib/settings/background-settings'

const DEFAULT_BACKGROUND_SETTINGS: BackgroundConfigApiData = {
  custom: {
    active: true,
    path: {
      pc: '',
      mobile: '',
    },
  },
  timeline: {
    mode: 'season',
    seasons: {
      spring: '',
      summer: '',
      autumn: '',
      winter: '',
    },
  },
  transitionStyle: 'center-fade',
  transitionDurationMs: 420,
}

const VALID_TRANSITION_STYLES: BackgroundTransitionStyle[] = [
  'none',
  'center-fade',
  'cross-fade',
  'slide-up',
  'zoom-fade',
]

const VALID_TIMELINE_MODES: TimelineBackgroundMode[] = ['season', 'game', 'default']
const TIMELINE_SEASONS: TimelineSeason[] = ['spring', 'summer', 'autumn', 'winter']

async function removeCustomSeasonFiles(season: TimelineSeason) {
  try {
    const customBgDir = path.join(getAssetsDir(), 'bg', 'custom')
    const entries = await fs.readdir(customBgDir)
    const prefix = `season-${season}-`
    for (const entry of entries) {
      if (!entry.startsWith(prefix)) continue
      const filePath = path.join(customBgDir, entry)
      const stat = await fs.stat(filePath)
      if (stat.isFile()) {
        await fs.unlink(filePath)
      }
    }
  } catch {
    // Directory or file may not exist yet.
  }
}

// 读取背景设置
async function readBackgroundSettings(): Promise<BackgroundConfigApiData> {
  const fullConfig = await readConfig()
  const settings = (fullConfig['settings'] || {}) as Record<string, unknown>
  const appearance = (settings['appearance'] || {}) as Record<string, unknown>
  const background = (appearance['background'] || {}) as Record<string, unknown>
  const custom = (background['custom'] || {}) as Record<string, unknown>
  const p = (custom['path'] || {}) as Record<string, unknown>
  const timeline = (background['timeline'] || {}) as Record<string, unknown>
  const seasons = (timeline['seasons'] || {}) as Record<string, unknown>

  const transitionStyle = background['transitionStyle'] as string
  const transitionDurationMs = Number(background['transitionDurationMs'])
  const timelineMode = timeline['mode'] as string

  return {
    custom: {
      active:
        typeof custom['active'] === 'boolean'
          ? custom['active']
          : DEFAULT_BACKGROUND_SETTINGS.custom.active,
      path: {
        pc: typeof p['pc'] === 'string' ? p['pc'] : DEFAULT_BACKGROUND_SETTINGS.custom.path.pc,
        mobile:
          typeof p['mobile'] === 'string'
            ? p['mobile']
            : DEFAULT_BACKGROUND_SETTINGS.custom.path.mobile,
      },
    },
    timeline: {
      mode: VALID_TIMELINE_MODES.includes(timelineMode as TimelineBackgroundMode)
        ? (timelineMode as TimelineBackgroundMode)
        : DEFAULT_BACKGROUND_SETTINGS.timeline.mode,
      seasons: {
        spring: typeof seasons['spring'] === 'string' ? seasons['spring'].trim() : '',
        summer: typeof seasons['summer'] === 'string' ? seasons['summer'].trim() : '',
        autumn: typeof seasons['autumn'] === 'string' ? seasons['autumn'].trim() : '',
        winter: typeof seasons['winter'] === 'string' ? seasons['winter'].trim() : '',
      },
    },
    transitionStyle: VALID_TRANSITION_STYLES.includes(transitionStyle as BackgroundTransitionStyle)
      ? (transitionStyle as BackgroundTransitionStyle)
      : DEFAULT_BACKGROUND_SETTINGS.transitionStyle,
    transitionDurationMs:
      Number.isFinite(transitionDurationMs) && transitionDurationMs >= 0
        ? Math.min(3000, Math.max(0, Math.round(transitionDurationMs)))
        : DEFAULT_BACKGROUND_SETTINGS.transitionDurationMs,
  }
}

// 获取背景设置
export async function GET(_req: NextRequest) {
  try {
    const settings = await readBackgroundSettings()
    return NextResponse.json({ data: settings })
  } catch (error) {
    console.error('Get background settings failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '获取背景设置失败' },
      { status: 500 },
    )
  }
}

// 更新背景设置
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { custom, timeline, transitionStyle, transitionDurationMs } =
      body as BackgroundConfigPatch

    const current = await readBackgroundSettings()
    const clearedSeasons: TimelineSeason[] = []

    if (custom && typeof custom === 'object') {
      if (typeof custom.active === 'boolean') {
        current.custom.active = custom.active
      }
      if (custom.path && typeof custom.path === 'object') {
        if (typeof custom.path.pc === 'string') {
          current.custom.path.pc = custom.path.pc
        }
        if (typeof custom.path.mobile === 'string') {
          current.custom.path.mobile = custom.path.mobile
        }
      }
    }

    if (timeline && typeof timeline === 'object') {
      if (
        typeof timeline.mode === 'string' &&
        VALID_TIMELINE_MODES.includes(timeline.mode as TimelineBackgroundMode)
      ) {
        current.timeline.mode = timeline.mode as TimelineBackgroundMode
      }
      if (timeline.seasons && typeof timeline.seasons === 'object') {
        for (const season of TIMELINE_SEASONS) {
          const nextValue = timeline.seasons[season]
          if (typeof nextValue === 'string') {
            const trimmed = nextValue.trim()
            if (!trimmed && current.timeline.seasons[season]) {
              clearedSeasons.push(season)
            }
            current.timeline.seasons[season] = trimmed
          }
        }
      }
    }

    if (
      typeof transitionStyle === 'string' &&
      VALID_TRANSITION_STYLES.includes(transitionStyle as BackgroundTransitionStyle)
    ) {
      current.transitionStyle = transitionStyle as BackgroundTransitionStyle
    }

    if (typeof transitionDurationMs === 'number' && Number.isFinite(transitionDurationMs)) {
      current.transitionDurationMs = Math.min(3000, Math.max(0, Math.round(transitionDurationMs)))
    }

    // 只更新 settings.appearance.background，不影响其他属性
    await updateConfigSection(['settings', 'appearance', 'background'], {
      custom: current.custom,
      timeline: current.timeline,
      transitionStyle: current.transitionStyle,
      transitionDurationMs: current.transitionDurationMs,
    })

    for (const season of clearedSeasons) {
      await removeCustomSeasonFiles(season)
    }

    return NextResponse.json({ data: current })
  } catch (error) {
    console.error('Update background settings failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '更新背景设置失败' },
      { status: 500 },
    )
  }
}
