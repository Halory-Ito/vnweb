import { Tags, Pencil, Trash2, Plus } from 'lucide-react'

import { usePvCategories } from '../hooks/use-pv-categories'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { BusyLabel } from '@/components/ui/loading'
import { Spinner } from '@/components/ui/spinner'

export function PvCategoryManager({
  active,
  onChange,
}: {
  active: string | null
  onChange: (value: string | null) => void
}) {
  const c = usePvCategories(active, onChange)
  return (
    <Dialog open={c.open} onOpenChange={c.changeOpen}>
      <DialogTrigger asChild>
        <Button type="button" className="h-9" variant="outline">
          <Tags />
          分类管理
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={!c.pending}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-md"
      >
        <DialogHeader>
          <DialogTitle>{c.removing ? '删除分类' : '分类管理'}</DialogTitle>
          <DialogDescription className={c.removing ? 'break-all' : 'sr-only'}>
            {c.removing ? (
              <>
                确定删除「{c.removing}」吗？{c.counts[c.removing]} 条 PV
                将移至「未分类」，视频会保留。
              </>
            ) : (
              '新增、重命名或删除 PV 分类'
            )}
          </DialogDescription>
        </DialogHeader>
        {c.removing ? (
          <DialogFooter>
            <Button variant="outline" disabled={c.pending} onClick={c.reset}>
              取消
            </Button>
            <Button variant="destructive" disabled={c.pending} onClick={c.submit}>
              <BusyLabel busy={c.pending}>确认删除</BusyLabel>
            </Button>
          </DialogFooter>
        ) : c.options.isLoading ? (
          <Spinner className="mx-auto my-3 size-5" aria-label="正在加载分类" />
        ) : c.options.isError ? (
          <Button variant="outline" onClick={() => void c.options.refetch()}>
            重试加载分类
          </Button>
        ) : (
          <>
            <form
              className="flex min-w-0 gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                c.submit()
              }}
            >
              <Input
                key={c.editing}
                autoFocus={!!c.editing}
                aria-label="分类名称"
                disabled={c.pending}
                maxLength={100}
                placeholder="输入分类名称"
                value={c.name}
                onChange={(e) => c.setName(e.target.value)}
              />
              {c.editing && (
                <Button type="button" variant="outline" disabled={c.pending} onClick={c.reset}>
                  取消
                </Button>
              )}
              <Button type="submit" disabled={!c.valid}>
                {!c.editing && <Plus />}
                <BusyLabel busy={c.pending}>{c.editing ? '保存' : '新增'}</BusyLabel>
              </Button>
            </form>
            <ul className="flex max-h-[50dvh] min-w-0 flex-col gap-1 overflow-y-auto overscroll-contain">
              {c.options.data?.categories.map((item) => (
                <li
                  key={item}
                  className="hover:bg-muted flex min-w-0 items-center gap-2 rounded-md px-2 py-1"
                >
                  <span title={item} className="min-w-0 flex-1 truncate text-sm">
                    {item}
                  </span>
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {c.counts[item]} 条
                  </span>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    disabled={c.pending}
                    aria-label={'重命名 ' + item}
                    title="重命名"
                    onClick={() => c.edit(item)}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="text-destructive"
                    disabled={c.pending}
                    aria-label={'删除 ' + item}
                    title="删除"
                    onClick={() => c.remove(item)}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          </>
        )}
        {c.error && (
          <p className="text-destructive text-sm" role="alert">
            {c.error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
