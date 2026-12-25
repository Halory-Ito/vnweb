import { randomUUID } from 'node:crypto'
import { stat } from 'node:fs/promises'

import { normalizeWindowsExePath } from './magpie-process'
import { hasControlCharacters } from '@/lib/settings/app-settings'
import { LAUNCH_TOOL_REGISTRY, validLogo } from '@/lib/settings/launch-tools'
import { normalizeLunaTranslatorSettings } from '@/lib/settings/luna-translator-settings'
import { normalizeMagpieSettings } from '@/lib/settings/magpie-settings'

import type { LaunchTool, LaunchToolChange, LaunchToolId } from '@/types/launch-tools'

type Settings = Record<string, unknown>
export function localExe(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    !hasControlCharacters(value) &&
    /^[a-z]:[\\/][^":*?<>|]+\.exe$/i.test(value)
  )
}
export function getTools(settings: Settings) {
  const config = settings.launchTools as
    | {
        order?: LaunchToolId[]
        custom?: LaunchTool[]
        logos?: Record<string, string>
        removed?: LaunchToolId[]
      }
    | undefined
  const tools = LAUNCH_TOOL_REGISTRY.filter(
    (t) => !Array.isArray(config?.removed) || !config.removed.includes(t.id),
  ).map((t) => {
    const { enabled, exePath } =
      t.id === 'magpie'
        ? normalizeMagpieSettings(settings.magpie)
        : normalizeLunaTranslatorSettings(settings.lunaTranslator)
    const logo = config?.logos?.[t.id]
    return { ...t, enabled, exePath, logo: logo && validLogo(logo) ? logo : t.logo }
  })
  if (Array.isArray(config?.custom))
    for (const t of config.custom) {
      if (
        t &&
        typeof t.id === 'string' &&
        /^custom-[a-f0-9-]{36}$/.test(t.id) &&
        typeof t.name === 'string' &&
        localExe(t.exePath) &&
        !tools.some((x) => x.id === t.id)
      ) {
        tools.push({ ...t, enabled: t.enabled === true, logo: validLogo(t.logo) ? t.logo : '' })
      }
    }
  return ordered(tools, Array.isArray(config?.order) ? config.order : [])
}
function ordered(tools: LaunchTool[], order: LaunchToolId[]) {
  const ids = new Set([...order, ...tools.map((t) => t.id)])
  return Array.from(ids).flatMap((id) => tools.filter((t) => t.id === id))
}
export class InvalidTool extends Error {}
export async function changeTools(settings: Settings, change: LaunchToolChange) {
  let tools = getTools(settings)
  if ('order' in change) {
    if (!Array.isArray(change.order) || !change.order.every((id) => tools.some((t) => t.id === id)))
      throw new InvalidTool('启动顺序无效')
    tools = ordered(tools, change.order)
  } else if ('remove' in change) {
    const id = change.remove
    if (!tools.some((t) => t.id === id)) throw new InvalidTool('软件不存在')
    if (id === 'magpie' || id === 'lunaTranslator') {
      settings[id] = { ...(settings[id] as Settings), enabled: false, exePath: '' }
    }
    tools = tools.filter((t) => t.id !== id)
  } else if ('restoreBuiltins' in change) {
    for (const builtin of LAUNCH_TOOL_REGISTRY) {
      if (!tools.some((t) => t.id === builtin.id)) tools.push({ ...builtin })
    }
  } else if ('tool' in change) {
    const draft = change.tool
    if (
      !draft ||
      typeof draft.name !== 'string' ||
      typeof draft.exePath !== 'string' ||
      !validLogo(draft.logo)
    )
      throw new InvalidTool('软件信息或图标无效')
    const current = tools.find((t) => t.id === draft.id)
    if (draft.id !== undefined && !current) throw new InvalidTool('软件不存在')
    const builtin = LAUNCH_TOOL_REGISTRY.find((t) => t.id === draft.id)
    const name = builtin?.name ?? draft.name.trim()
    if (!name || name.length > 48 || hasControlCharacters(name))
      throw new InvalidTool('请输入有效的软件名称')
    const exePath = normalizeWindowsExePath(draft.exePath)
    if (exePath !== current?.exePath && (exePath || !builtin)) {
      if (
        !localExe(exePath) ||
        !(await stat(/*turbopackIgnore: true*/ exePath).catch(() => null))?.isFile()
      )
        throw new InvalidTool('请选择本机存在的 .exe 文件')
    }
    const logo = draft.logo || builtin?.logo || ''
    if (current) Object.assign(current, { name, exePath, logo })
    else tools.push({ id: `custom-${randomUUID()}`, name, exePath, logo, enabled: false })
  } else {
    const tool = tools.find((t) => t.id === change.id)
    if (!tool || typeof change.enabled !== 'boolean') throw new InvalidTool('开关参数无效')
    tool.enabled = change.enabled
  }
  const logos: Record<string, string> = {}
  for (const { id, logo, enabled, exePath } of tools) {
    if (id !== 'magpie' && id !== 'lunaTranslator') continue
    logos[id] = logo
    if (('tool' in change && change.tool.id === id) || ('enabled' in change && change.id === id)) {
      settings[id] = { ...(settings[id] as Settings), enabled, exePath }
    }
  }
  settings.launchTools = {
    removed: LAUNCH_TOOL_REGISTRY.filter((b) => !tools.some((t) => t.id === b.id)).map((b) => b.id),
    order: tools.map((t) => t.id),
    logos,
    custom: tools.filter((t) => t.id.startsWith('custom-')),
  }
  return tools
}
