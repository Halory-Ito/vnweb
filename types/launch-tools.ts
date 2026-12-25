export type LaunchToolId = 'magpie' | 'lunaTranslator' | `custom-${string}`
export type LaunchTool = {
  id: LaunchToolId
  name: string
  logo: string
  exePath: string
  enabled: boolean
}
export type LaunchToolChange =
  | { order: LaunchToolId[] }
  | { remove: LaunchToolId }
  | { restoreBuiltins: true }
  | { id: LaunchToolId; enabled: boolean }
  | { tool: Omit<LaunchTool, 'enabled' | 'id'> & { id?: LaunchToolId } }
