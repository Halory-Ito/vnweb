import { ListChecksIcon } from 'lucide-react'

import { useTierPicker } from '../hooks/use-tier-picker'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

import type { GameCardListItem } from '@/types/game'

type Props = {
  games: GameCardListItem[]
  pool: GameCardListItem[] | null
  onApply: (ids: string[] | null) => void
}
export default function TierPicker({ games, pool, onApply }: Props) {
  const p = useTierPicker(games, pool)
  return (
    <Dialog open={p.open} onOpenChange={p.changeOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-9" disabled={!games.length}>
          <ListChecksIcon />
          自选
          {pool && (
            <span className="bg-primary text-primary-foreground rounded-full px-1.5 text-xs">
              {pool.length}
            </span>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="flex max-h-[90dvh] flex-col sm:max-w-xl"
      >
        <DialogHeader>
          <DialogTitle>自选游戏</DialogTitle>
        </DialogHeader>
        <Input
          type="search"
          className="h-9 shrink-0"
          placeholder="搜索游戏名称或原名"
          aria-label="搜索游戏名称或原名"
          value={p.term}
          onChange={(e) => p.setTerm(e.target.value)}
        />
        <div className="flex flex-wrap items-center gap-1">
          <Button
            size="sm"
            variant="outline"
            aria-pressed={p.onlySelected}
            className="aria-pressed:bg-accent mr-auto"
            onClick={() => p.setOnlySelected(!p.onlySelected)}
          >
            仅看已选 · {p.selected.size}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={p.onlySelected || !p.results.length}
            onClick={p.selectResults}
          >
            全选结果
          </Button>
          <Button size="sm" variant="ghost" disabled={!p.selected.size} onClick={p.clear}>
            清空
          </Button>
        </div>
        <div className="h-[44dvh] min-h-0 overflow-y-auto overscroll-contain">
          {p.results.map((game) => (
            <label
              key={game.id}
              className="hover:bg-accent flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 py-1 [contain-intrinsic-size:auto_2.75rem] [content-visibility:auto]"
            >
              <Checkbox
                checked={p.selected.has(game.id)}
                onCheckedChange={() => p.toggle(game.id)}
              />
              <span className="min-w-0 text-sm wrap-anywhere">{game.title}</span>
            </label>
          ))}
          {!p.results.length && (
            <p className="text-muted-foreground py-6 text-center text-sm">
              {p.onlySelected && !p.selected.size ? '尚未选择游戏' : '没有匹配的游戏'}
            </p>
          )}
        </div>
        <DialogFooter>
          {pool && (
            <DialogClose asChild>
              <Button variant="ghost" className="sm:mr-auto" onClick={() => onApply(null)}>
                恢复全部游戏
              </Button>
            </DialogClose>
          )}
          <DialogClose asChild>
            <Button variant="outline">取消</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button disabled={!p.selected.size} onClick={() => onApply([...p.selected])}>
              应用自选
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
