import { ChevronDownIcon, FolderOpenIcon, UploadIcon, RotateCcwIcon } from 'lucide-react'
import { useRef } from 'react'

import { useLaunchToolEditor } from '../hooks/use-launch-tool-editor'
import { LaunchToolLogo } from './launch-tool-card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LAUNCH_TOOL_REGISTRY } from '@/lib/settings/launch-tools'

import type { LaunchTool, LaunchToolChange } from '@/types'

type Props = {
  initial: LaunchTool | 'new'
  busy: boolean
  close: () => void
  save: (change: LaunchToolChange) => void
}
export function LaunchToolEditor({ initial, busy, close, save }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const e = useLaunchToolEditor(initial)
  const disabled = busy || e.upload.isPending || e.pick.isPending
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close()
      }}
    >
      <DialogContent aria-describedby={undefined} className="max-h-[90dvh] overflow-y-auto">
        <DialogTitle>{e.tool ? '编辑联动软件' : '添加联动软件'}</DialogTitle>
        <form
          className="grid min-w-0 gap-5"
          onSubmit={(event) => {
            event.preventDefault()
            if (!disabled && e.valid) save({ tool: e.draft })
          }}
        >
          <fieldset disabled={disabled} className="grid min-w-0 gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={disabled}
                    aria-label="选择软件图标"
                    className="h-14 shrink-0 gap-1 px-2"
                  >
                    <LaunchToolLogo logo={e.logo} />
                    <ChevronDownIcon className="text-muted-foreground size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  <DropdownMenuRadioGroup value={e.logo} onValueChange={e.setLogo}>
                    {LAUNCH_TOOL_REGISTRY.map((tool) => (
                      <DropdownMenuRadioItem key={tool.id} value={tool.logo}>
                        <img
                          src={tool.logo}
                          width={20}
                          height={20}
                          alt=""
                          className="size-5 object-contain"
                        />
                        {tool.name}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => fileInput.current?.click()}>
                    <UploadIcon />
                    上传图标
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => e.setLogo(e.builtin?.logo ?? '')}>
                    <RotateCcwIcon />
                    恢复默认图标
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>{' '}
              <input
                ref={fileInput}
                hidden
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.ico"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (file) e.upload.mutate(file)
                }}
              />
              <div className="grid min-w-0 flex-1 gap-2">
                <Label htmlFor="tool-name">软件名称</Label>
                <Input
                  id="tool-name"
                  maxLength={48}
                  required
                  readOnly={!!e.builtin}
                  value={e.name}
                  onChange={(event) => e.setName(event.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="tool-path">可执行文件路径</Label>
              <div className="flex gap-2">
                <Input
                  id="tool-path"
                  className="min-w-0 flex-1"
                  required={!e.builtin}
                  value={e.exePath}
                  onChange={(event) => e.setPath(event.target.value)}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label="选择可执行文件"
                  onClick={() => e.pick.mutate()}
                >
                  <FolderOpenIcon />
                </Button>
              </div>
            </div>
          </fieldset>
          <DialogFooter>
            <Button type="submit" variant="outline" disabled={disabled || !e.valid}>
              保存
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
