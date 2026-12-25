import { Download } from 'lucide-react'
import { useState, useId } from 'react'

import { usePvDownload, type DownloadSource } from '../hooks/use-pv-download'
import { usePlayerScreen } from '../hooks/use-pv-fullscreen'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BusyLabel } from '@/components/ui/loading'
import {
  Select,
  SelectTrigger,
  SelectGroup,
  SelectContent,
  SelectValue,
  SelectItem,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'

export function PvDownload(input: DownloadSource) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label="下载视频"
          title="下载视频"
          className="text-white hover:bg-white/15 hover:text-white dark:hover:bg-white/15"
        >
          <Download />
        </Button>
      </DialogTrigger>
      {open && <DownloadForm input={input} close={() => setOpen(false)} />}
    </Dialog>
  )
}

function DownloadForm({ input, close }: { input: DownloadSource; close: () => void }) {
  const { container } = usePlayerScreen()
  const d = usePvDownload(input, close)
  const id = useId()
  return (
    <DialogContent container={container} className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
      <DialogHeader>
        <DialogTitle>下载视频</DialogTitle>
        <DialogDescription className="sr-only">
          选择文件名、清晰度和要单独保存的封面。
        </DialogDescription>
      </DialogHeader>
      <form
        className="flex min-w-0 flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          e.stopPropagation()
          if (d.valid) d.start()
        }}
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor={id}>文件名</Label>
          <Input
            id={id}
            required
            maxLength={120}
            disabled={d.pending}
            value={d.name}
            onChange={(e) => d.setName(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={id + 'quality'}>清晰度</Label>
          <Select
            disabled={!input.link || d.pending}
            value={String(d.height)}
            onValueChange={(v) => d.setHeight(Number(v))}
          >
            <SelectTrigger id={id + 'quality'} className="w-full">
              <SelectValue />
              {d.loading && <Spinner />}
            </SelectTrigger>
            <SelectContent container={container}>
              <SelectGroup>
                <SelectItem value="0">{input.link ? '自动（最高 1080p）' : '原始文件'}</SelectItem>
                {d.levels.map((h) => (
                  <SelectItem key={h} value={String(h)}>
                    {h}p
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {d.failed && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={d.pending}
              onClick={d.retry}
            >
              重新读取视频信息
            </Button>
          )}
        </div>
        {d.canInclude && (
          <div className="flex flex-col gap-3">
            <Label>
              <Checkbox
                checked={d.include}
                disabled={d.pending}
                onCheckedChange={(v) => d.setInclude(v === true)}
              />
              同时下载封面（单独保存）
            </Label>
            {d.include &&
              (d.cover ? (
                <div className="flex items-center gap-3">
                  <img
                    src={d.cover}
                    alt="封面预览"
                    referrerPolicy="no-referrer"
                    className="bg-muted aspect-video w-24 rounded-md object-contain"
                  />
                  <Select value={d.cover} disabled={d.pending} onValueChange={d.choose}>
                    <SelectTrigger aria-label="封面尺寸" className="min-w-0 flex-1">
                      <SelectValue />
                      {d.loadingCover && <Spinner />}
                    </SelectTrigger>
                    <SelectContent container={container}>
                      <SelectGroup>
                        {Array.from(d.covers, ([src, label]) => (
                          <SelectItem key={src} value={src}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <p role="status" className="text-sm">
                  {d.loadingCover ? <Spinner aria-label="正在读取封面" /> : '暂无可用封面'}
                </p>
              ))}
          </div>
        )}
        {d.message && (
          <p role="alert" className="text-destructive text-sm">
            {d.message}
          </p>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              取消
            </Button>
          </DialogClose>
          <Button type="submit" disabled={!d.valid}>
            <BusyLabel busy={d.pending}>
              <Download /> 开始下载
            </BusyLabel>
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
