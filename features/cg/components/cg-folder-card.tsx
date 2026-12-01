'use client'

import {
  DownloadIcon,
  ExternalLinkIcon,
  FolderOpenIcon,
  MoreHorizontalIcon,
  PaletteIcon,
  Trash2Icon,
} from 'lucide-react'
import Link from 'next/link'

import { CgFolderCover } from './cg-folder-cover'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { getCgGameTitle } from '@/features/cg/lib/cg-format'
import { useLibraryFolderColor } from '@/features/home/hooks/use-library-folder-color'

import type { CgGameFolder } from '@/types/cg'

type CgFolderCardProps = {
  folder: CgGameFolder
  isEditMode: boolean
  paletteColor?: string
  onImport: (folder: CgGameFolder) => void
  onClear: (folder: CgGameFolder) => void
}

export function CgFolderCard({
  folder,
  isEditMode,
  paletteColor,
  onImport,
  onClear,
}: CgFolderCardProps) {
  const href = `/cg/${folder.gameId}`
  const title = getCgGameTitle(folder.gameName, folder.gameNameCn)
  const { color: customColor, open, setOpen, setColor, resetColor } = useLibraryFolderColor(href)
  const color = customColor ?? paletteColor

  return (
    <div className="relative min-w-0">
      <Link
        href={href}
        className="group focus-visible:ring-ring block h-full rounded-xl pt-2 outline-none focus-visible:ring-2"
        aria-label={`${title}，${folder.cgCount} 张 CG`}
      >
        <span
          aria-hidden
          className="bg-muted absolute top-0 left-0 h-4 w-2/5 rounded-t-lg border-x border-t"
          style={
            color
              ? { backgroundColor: `color-mix(in oklab, ${color} 60%, var(--muted))` }
              : undefined
          }
        />
        <span
          className="bg-background/85 before:bg-foreground/[0.08] relative flex h-full flex-col gap-2 rounded-xl border p-2 group-hover:shadow-md before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:opacity-0 group-hover:before:opacity-100 group-focus-visible:before:opacity-100 motion-safe:transition-shadow motion-safe:duration-150 motion-safe:before:transition-opacity motion-safe:before:duration-150 sm:p-2.5"
          style={
            color
              ? { backgroundColor: `color-mix(in oklab, ${color} 24%, var(--background))` }
              : undefined
          }
        >
          <CgFolderCover gameCover={folder.gameCover} previewCgs={folder.previewCgs} />
          <span className="flex min-w-0 items-center justify-between gap-1.5">
            <span className="truncate text-sm font-semibold" title={title}>
              {title}
            </span>
            <span className="text-muted-foreground flex shrink-0 items-center gap-1.5 text-xs tabular-nums">
              <FolderOpenIcon
                aria-hidden="true"
                className="text-foreground size-3.5 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 motion-safe:transition-opacity motion-safe:duration-150"
              />
              {folder.cgCount}
            </span>
          </span>
        </span>
      </Link>

      {isEditMode ? (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                className="absolute top-4 right-2"
                aria-label={`管理 CG 文件夹：${title}`}
              >
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => onImport(folder)}>
                <DownloadIcon /> 导入 CG
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setOpen(true)}>
                <PaletteIcon /> 自定义颜色
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/game/info/${folder.gameId}/cg`}>
                  <ExternalLinkIcon /> 前往游戏详情
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={folder.cgCount === 0}
                onSelect={() => onClear(folder)}
              >
                <Trash2Icon /> 清空 CG
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>文件夹颜色</DialogTitle>
                <DialogDescription>{title}</DialogDescription>
              </DialogHeader>
              <Input
                type="color"
                aria-label="选择文件夹颜色"
                value={color ?? '#64748b'}
                onChange={(event) => setColor(event.target.value)}
                className="h-10 w-24 cursor-pointer p-1"
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!customColor}
                  onClick={resetColor}
                >
                  {paletteColor ? '跟随色板' : '恢复默认色'}
                </Button>
                <Button type="button" onClick={() => setOpen(false)}>
                  完成
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      ) : null}
    </div>
  )
}
