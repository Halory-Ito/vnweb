import { getSaveHistoryError, useGameSaveHistory } from '../hooks/use-game-save-history'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { BusyLabel } from '@/components/ui/loading'
import { Skeleton } from '@/components/ui/skeleton'

export function GameSaveHistoryDialog({ gameId }: { gameId: number }) {
  const { open, changeOpen, selected, setSelected, history, restore } = useGameSaveHistory(gameId)

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          存档备份历史
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[min(85dvh,42rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{selected ? '确认恢复存档' : '存档备份历史'}</DialogTitle>
          <DialogDescription className={selected ? undefined : 'sr-only'}>
            {selected
              ? '请先退出游戏。恢复将替换当前存档目录，原有存档会先保存为一份新备份。'
              : '查看并恢复此游戏的存档备份。'}
          </DialogDescription>
        </DialogHeader>
        {selected ? (
          <>
            <p className="text-sm wrap-anywhere">{history.data?.saveDir}</p>
            <p className="text-sm">{new Date(selected.createdAt).toLocaleString()}</p>
            <DialogFooter>
              <Button
                variant="outline"
                disabled={restore.isPending}
                onClick={() => setSelected(null)}
              >
                返回
              </Button>
              <Button
                variant="destructive"
                disabled={restore.isPending}
                onClick={() => restore.mutate(selected.id)}
              >
                <BusyLabel busy={restore.isPending}>确认恢复</BusyLabel>
              </Button>
            </DialogFooter>
          </>
        ) : history.isPending ? (
          <Skeleton className="h-12 w-full" />
        ) : history.isError ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="alert" className="text-destructive text-sm">
              {getSaveHistoryError(history.error)}
            </p>
            <Button variant="outline" onClick={() => void history.refetch()}>
              重试
            </Button>
          </div>
        ) : history.data.snapshots.length ? (
          <ul className="divide-y rounded-md border">
            {history.data.snapshots.map((snapshot) => (
              <li
                key={snapshot.id}
                className="flex flex-wrap items-center justify-between gap-2 p-3"
              >
                <span className="text-sm">
                  {snapshot.legacy ? '旧版备份 · ' : ''}
                  {new Date(snapshot.createdAt).toLocaleString()}
                </span>
                <Button variant="outline" size="sm" onClick={() => setSelected(snapshot)}>
                  恢复
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">暂无存档备份</p>
        )}
      </DialogContent>
    </Dialog>
  )
}
