import { SettingsIcon, PencilIcon, Trash2Icon } from 'lucide-react'

import { LaunchToolLogo } from './launch-tool-card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

import type { LaunchTool } from '@/types'

type Props = {
  items: LaunchTool[]
  busy: boolean
  edit: (tool: LaunchTool) => void
  remove: (tool: LaunchTool) => void
}

export function LaunchToolsManager({ items, busy, edit, remove }: Props) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="icon-sm"
          type="button"
          disabled={busy}
          title="管理联动软件"
          aria-label="管理联动软件"
        >
          <SettingsIcon />
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>管理联动软件</DialogTitle>
        <ul className="max-h-[65dvh] min-w-0 divide-y overflow-y-auto">
          {items.map((tool) => (
            <li key={tool.id} className="flex items-center gap-2 py-3 first:pt-0 last:pb-0">
              <LaunchToolLogo logo={tool.logo} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium" title={tool.name}>
                {tool.name}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={busy}
                title="编辑"
                aria-label={`编辑 ${tool.name}`}
                onClick={() => edit(tool)}
              >
                <PencilIcon />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={busy}
                title="删除"
                aria-label={`删除 ${tool.name}`}
                className="hover:text-destructive"
                onClick={() => remove(tool)}
              >
                <Trash2Icon />
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
