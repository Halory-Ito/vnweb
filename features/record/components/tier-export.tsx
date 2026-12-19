import { DownloadIcon, LoaderCircleIcon } from 'lucide-react'

import { useTierExport } from '../hooks/use-tier-export'
import { ratios, type TierRows } from '../lib/export-tiers'
import { Button } from '@/components/ui/button'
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
import { Slider } from '@/components/ui/slider'

export default function TierExport({ rows, disabled }: { rows: TierRows; disabled: boolean }) {
  const p = useTierExport(rows)
  return (
    <Dialog open={p.open} onOpenChange={p.changeOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="h-9"
          disabled={disabled || !rows.some((row) => row.games.length)}
        >
          <DownloadIcon />
          导出
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle>导出评价榜</DialogTitle>
        </DialogHeader>
        <div className="bg-muted/50 grid h-[40dvh] place-items-center rounded-lg p-3">
          {!p.valid ? (
            <span role="alert" className="text-sm">
              宽高请输入 1 至 3999 的整数，长边最多为短边的 16 倍
            </span>
          ) : !p.preview ? (
            <LoaderCircleIcon aria-label="正在生成预览" className="animate-spin" />
          ) : p.preview.url ? (
            <div
              className="size-full bg-contain bg-center bg-no-repeat"
              role="img"
              aria-label="评价榜预览"
              style={{ backgroundImage: 'url(' + p.preview.url + ')' }}
            />
          ) : (
            <Button variant="outline" onClick={p.reload}>
              生成失败，重试
            </Button>
          )}
        </div>
        <div role="group" aria-label="图片比例" className="flex flex-wrap items-center gap-2">
          <span className="mr-2 text-sm">图片比例</span>
          {ratios.map((r) => (
            <Button
              key={r}
              size="sm"
              variant={r === p.ratio ? 'default' : 'outline'}
              aria-pressed={r === p.ratio}
              onClick={() => p.setRatio(r)}
            >
              {r}
            </Button>
          ))}
        </div>
        {p.ratio === '自定义' && (
          <div className="flex items-center gap-2 text-sm">
            <span className="mr-2">自定宽高</span>
            <Input
              aria-label="比例宽度"
              className="h-9 w-24"
              inputMode="numeric"
              maxLength={4}
              value={p.customWidth}
              onChange={(e) => p.setCustomWidth(e.target.value.replace(/\D/g, ''))}
            />
            <span>:</span>
            <Input
              aria-label="比例高度"
              className="h-9 w-24"
              inputMode="numeric"
              maxLength={4}
              value={p.customHeight}
              onChange={(e) => p.setCustomHeight(e.target.value.replace(/\D/g, ''))}
            />
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ['卡片圆角', p.radius, p.setRadius, 60],
              ['卡片间距', p.gap, p.setGap, 48],
            ] as const
          ).map(([label, value, set, max]) => (
            <div key={label} className="flex items-center gap-3 text-sm">
              <span className="shrink-0">{label}</span>
              <Slider
                thumbLabel={label}
                min={0}
                max={max}
                step={1}
                value={[value]}
                onValueChange={([n]) => set(n)}
              />
              <span className="w-12 shrink-0 text-right tabular-nums">{value} px</span>
            </div>
          ))}
        </div>
        <div role="group" aria-label="背景颜色" className="flex flex-wrap items-center gap-2">
          <span className="mr-2 text-sm">背景颜色</span>
          {(['白色', '黑色'] as const).map((c) => (
            <Button
              key={c}
              size="sm"
              variant={c === p.background ? 'default' : 'outline'}
              aria-pressed={c === p.background}
              onClick={() => p.setBackground(c)}
            >
              {c}
            </Button>
          ))}
        </div>
        <DialogFooter className="items-center">
          {p.preview?.url && (
            <span className="text-muted-foreground mr-auto text-sm">
              {p.preview.width} × {p.preview.height} px
            </span>
          )}
          <DialogClose asChild>
            <Button variant="outline">取消</Button>
          </DialogClose>
          {p.downloadUrl ? (
            <Button asChild>
              <a href={p.downloadUrl} download={'从拉到夯-' + p.background + '背景.png'}>
                <DownloadIcon />
                下载 PNG
              </a>
            </Button>
          ) : (
            <Button disabled>
              <DownloadIcon />
              下载 PNG
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
