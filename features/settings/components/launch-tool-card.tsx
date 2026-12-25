import { AppWindowIcon } from 'lucide-react'

import { Switch } from '@/components/ui/switch'

import type { LaunchTool } from '@/types'

export function LaunchToolLogo({ logo }: { logo: string }) {
  return logo ? (
    <img
      draggable={false}
      src={logo}
      alt=""
      width={40}
      height={40}
      className="size-10 object-contain"
    />
  ) : (
    <AppWindowIcon className="text-muted-foreground size-10" />
  )
}

export function LaunchToolCard({
  tool,
  busy,
  toggle,
}: {
  tool: LaunchTool
  busy: boolean
  toggle: (enabled: boolean) => void
}) {
  return (
    <article
      data-tool={tool.id}
      className="bg-muted/40 data-floating:bg-popover flex aspect-square min-w-0 cursor-grab flex-col items-center justify-center gap-3 rounded-xl p-3 data-floating:shadow-xl"
    >
      <div className="flex w-full flex-col items-center gap-2 text-center text-sm font-medium">
        <LaunchToolLogo logo={tool.logo} />
        <span title={tool.name} className="line-clamp-2 max-w-full wrap-anywhere">
          {tool.name}
        </span>
      </div>
      <Switch
        aria-label={`启动游戏时同时启动 ${tool.name}`}
        checked={tool.enabled}
        disabled={busy}
        onCheckedChange={toggle}
      />
    </article>
  )
}
