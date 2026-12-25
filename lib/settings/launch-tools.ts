import type { LaunchTool } from '@/types/launch-tools'

export const LAUNCH_TOOL_REGISTRY: LaunchTool[] = [
  { id: 'magpie', name: 'Magpie', logo: '/logos/magpie.png', exePath: '', enabled: false },
  {
    id: 'lunaTranslator',
    name: 'LunaTranslator',
    logo: '/logos/lunatranslator.png',
    exePath: '',
    enabled: false,
  },
]
export function validLogo(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    (value === '' ||
      LAUNCH_TOOL_REGISTRY.some((t) => t.logo === value) ||
      (value.length <= 120000 &&
        /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(value)))
  )
}
