import { Loader2Icon } from 'lucide-react'

import { useBackgroundCgPicker } from '../hooks/use-background-cg-picker'
import { BackgroundCgOption } from './background-cg-option'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Empty, EmptyTitle } from '@/components/ui/empty'
import { BusyLabel } from '@/components/ui/loading'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getCgGameTitle } from '@/features/cg'

export function BackgroundCgPicker({
  active,
  isSaving,
  onCancel,
  onSave,
}: {
  active: boolean
  isSaving: boolean
  onCancel: () => void
  onSave: (url: string) => void
}) {
  const picker = useBackgroundCgPicker(active)
  const activeQuery = picker.gameId ? picker.cgsQuery : picker.foldersQuery
  const selectedUrl = picker.selectedCg?.url.trim()

  return (
    <>
      {picker.folders.length > 0 ? (
        <Select
          value={picker.gameId}
          onValueChange={(value) => picker.selectGame(Number(value))}
          disabled={isSaving}
        >
          <SelectTrigger aria-label="选择游戏" className="w-full min-w-0 shrink-0 sm:max-w-xs">
            <SelectValue placeholder="选择游戏" />
          </SelectTrigger>
          <SelectContent className="max-w-(--radix-select-content-available-width)">
            <SelectGroup>
              {picker.folders.map((folder) => (
                <SelectItem
                  key={folder.gameId}
                  value={String(folder.gameId)}
                  className="wrap-anywhere whitespace-normal"
                >
                  {getCgGameTitle(folder.gameName, folder.gameNameCn)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      ) : null}
      {activeQuery.isLoading ? (
        <div role="status" className="text-muted-foreground flex items-center gap-2 py-5 text-sm">
          <Loader2Icon aria-hidden="true" className="size-4 motion-safe:animate-spin" />
          <span className="sr-only">正在加载 CG…</span>
        </div>
      ) : activeQuery.isError ? (
        <div className="flex flex-wrap items-center gap-2 py-2">
          <p role="alert" className="text-destructive text-sm">
            加载 CG 失败
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void activeQuery.refetch()}
          >
            重试
          </Button>
        </div>
      ) : picker.folders.length === 0 || (picker.gameId && picker.visibleCgs.length === 0) ? (
        <Empty showArtwork={false}>
          <EmptyTitle className="text-sm">暂无 CG 图片</EmptyTitle>
        </Empty>
      ) : null}
      {picker.visibleCgs.length > 0 ? (
        <div key={picker.gameId} className="min-h-0 overflow-y-auto overscroll-contain p-1">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {picker.visibleCgs.map((cg) => (
              <BackgroundCgOption
                key={`${cg.id}:${cg.thumbnail}:${cg.url}`}
                cg={cg}
                selected={picker.selectedCg?.id === cg.id}
                disabled={isSaving}
                onSelect={picker.setSelectedId}
              />
            ))}
          </div>
          {picker.canLoadMore ? (
            <Button
              type="button"
              variant="outline"
              className="mt-3 w-full"
              onClick={picker.loadMore}
              disabled={isSaving}
            >
              加载更多
            </Button>
          ) : null}
        </div>
      ) : null}
      <DialogFooter className="shrink-0">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
          取消
        </Button>
        <Button
          type="button"
          disabled={!selectedUrl || isSaving}
          onClick={() => selectedUrl && onSave(selectedUrl)}
        >
          <BusyLabel busy={isSaving}>设为背景</BusyLabel>
        </Button>
      </DialogFooter>
    </>
  )
}
