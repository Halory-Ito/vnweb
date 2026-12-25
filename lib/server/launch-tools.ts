import { readConfig } from './config-rw'
import { getTools } from './launch-tool-config'
import { launchConfiguredTool } from './luna-translator-launcher'
import { launchMagpieIfEnabled } from './magpie-launcher'

import type { LunaTranslatorLaunchResult, MagpieLaunchResult } from '@/types'

export async function launchToolsInPriorityOrder(context?: {
  gameId?: number
  gameName?: string
  exePath?: string
}) {
  const { settings } = await readConfig()
  const results: {
    magpie?: MagpieLaunchResult
    lunaTranslator?: LunaTranslatorLaunchResult
    toolWarnings: string[]
  } = { toolWarnings: [] }
  for (const tool of getTools(settings as Record<string, unknown>)) {
    if (tool.id === 'magpie') results.magpie = await launchMagpieIfEnabled(context)
    else {
      const result = await launchConfiguredTool(tool, tool.name)
      if (tool.id === 'lunaTranslator') results.lunaTranslator = result
      else if (result.warning) results.toolWarnings.push(result.warning)
    }
  }
  return results
}
