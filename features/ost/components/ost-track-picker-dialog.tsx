'use client'

import { Loader2Icon, Music2Icon, SearchIcon } from 'lucide-react'

import { useOstTrackPicker, type PickedOstTrack } from '../hooks/use-ost-track-picker'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Empty, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type OstTrackPickerDialogProps = {
  open: boolean
  excludeOstId?: number
  isSubmitting?: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (tracks: PickedOstTrack[]) => void | Promise<void>
}

export function OstTrackPickerDialog({
  open,
  excludeOstId,
  isSubmitting = false,
  onOpenChange,
  onConfirm,
}: OstTrackPickerDialogProps) {
  const picker = useOstTrackPicker(open, excludeOstId)

  const handleConfirm = async () => {
    const tracks = picker.getSelectedTracks()
    if (tracks.length === 0) return
    await onConfirm(tracks)
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent
        className="flex max-h-[85dvh] flex-col gap-4 overflow-hidden p-4 sm:max-w-2xl sm:p-6"
        aria-describedby={undefined}
      >
        <DialogHeader className="pr-8 text-left">
          <DialogTitle>从其他 OST 选择歌曲</DialogTitle>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            value={picker.selectedOstId}
            onValueChange={picker.setSelectedOstId}
            disabled={isSubmitting || picker.isLoading}
          >
            <SelectTrigger aria-label="按 OST 筛选" className="w-full min-w-0">
              <SelectValue placeholder="全部 OST 专辑" />
            </SelectTrigger>
            <SelectContent className="max-w-(--radix-select-content-available-width)">
              <SelectGroup>
                <SelectItem value="all">全部 OST 专辑（{picker.albums.length}）</SelectItem>
                {picker.albums.map((album) => (
                  <SelectItem key={album.id} value={String(album.id)}>
                    {album.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <div className="relative">
            <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={picker.keyword}
              disabled={isSubmitting}
              onChange={(event) => picker.setKeyword(event.target.value)}
              placeholder="搜索歌曲或专辑名称..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={isSubmitting || picker.filteredSongs.length === 0}
              onClick={picker.toggleSelectAllFiltered}
            >
              {picker.allFilteredSelected ? '取消全选当前' : '全选当前'}
            </Button>
            {picker.selectedIds.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                disabled={isSubmitting}
                onClick={picker.clearSelection}
              >
                清空已选
              </Button>
            ) : null}
          </div>
          <span className="text-muted-foreground tabular-nums">
            已选 {picker.selectedIds.length} 首 / 共 {picker.filteredSongs.length} 首
          </span>
        </div>

        <div className="min-h-48 flex-1 overflow-y-auto overscroll-contain rounded-xl border p-2">
          {picker.isLoading ? (
            <div className="text-muted-foreground flex h-40 items-center justify-center gap-2 text-sm">
              <Loader2Icon className="size-4 animate-spin" />
              正在加载曲目...
            </div>
          ) : picker.isError ? (
            <div className="flex h-40 flex-col items-center justify-center gap-2 text-center">
              <p className="text-destructive text-sm">加载曲目失败</p>
              <Button type="button" variant="outline" size="sm" onClick={picker.refetch}>
                重试
              </Button>
            </div>
          ) : picker.filteredSongs.length === 0 ? (
            <Empty showArtwork={false} className="py-10">
              <EmptyTitle className="text-sm">暂无可选曲目</EmptyTitle>
            </Empty>
          ) : (
            <div className="space-y-1">
              {picker.filteredSongs.map((song) => {
                const checked = picker.selectedIdSet.has(song.id)
                const album = picker.albumMap.get(song.ostId)
                return (
                  <label
                    key={song.id}
                    className="hover:bg-muted/40 flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 transition-colors"
                  >
                    <Checkbox
                      checked={checked}
                      disabled={isSubmitting}
                      onCheckedChange={() => picker.toggleSong(song.id)}
                    />
                    <Music2Icon className="text-muted-foreground size-3.5 shrink-0" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{song.name}</span>
                    {album ? (
                      <Badge
                        variant="outline"
                        className="max-w-44 shrink-0 truncate rounded-full px-2 text-xs"
                        title={album.name}
                      >
                        {album.name}
                      </Badge>
                    ) : null}
                  </label>
                )
              })}
            </div>
          )}
        </div>

        <DialogFooter className="flex-row justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          <Button
            type="button"
            disabled={isSubmitting || picker.selectedIds.length === 0}
            onClick={() => void handleConfirm()}
          >
            {isSubmitting ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                添加中...
              </>
            ) : (
              `添加所选（${picker.selectedIds.length}）`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
