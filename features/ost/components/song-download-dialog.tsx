'use client'

import { DownloadIcon } from 'lucide-react'
import { useId } from 'react'

import { useSongDownload } from '../hooks/use-song-download'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { BusyLabel } from '@/components/ui/loading'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'

import type { OstSongItem } from '@/types'

type SongDownloadDialogProps = {
  item: OstSongItem | null
  onOpenChange: (open: boolean) => void
}

export function SongDownloadDialog({ item, onOpenChange }: SongDownloadDialogProps) {
  const id = useId()
  const download = useSongDownload(item, () => onOpenChange(false))
  const showQuality =
    download.loadingMeta || download.kind === 'enhanced' || download.kind === 'meting'

  return (
    <Dialog open={Boolean(item)} onOpenChange={(open) => !download.pending && onOpenChange(open)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>下载歌曲</DialogTitle>
          <DialogDescription className="sr-only">
            设置文件名并选择音质后下载当前曲目。
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex min-w-0 flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault()
            if (download.valid) download.start()
          }}
        >
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor={id}>文件名</FieldLabel>
              <Input
                id={id}
                required
                maxLength={120}
                disabled={download.pending}
                value={download.name}
                onChange={(event) => download.setName(event.target.value)}
              />
            </Field>
            {showQuality ? (
              <Field>
                <FieldLabel htmlFor={id + 'quality'}>音质</FieldLabel>
                <Select
                  disabled={download.pending || download.loadingMeta}
                  value={download.quality}
                  onValueChange={download.setQuality}
                >
                  <SelectTrigger id={id + 'quality'} className="w-full">
                    <SelectValue />
                    {download.loadingMeta ? <Spinner /> : null}
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {download.options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            ) : null}
          </FieldGroup>
          {download.metaFailed ? (
            <Button type="button" variant="outline" size="sm" onClick={download.retryMeta}>
              重新读取音质
            </Button>
          ) : null}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={download.pending}>
                取消
              </Button>
            </DialogClose>
            <Button type="submit" disabled={!download.valid}>
              <BusyLabel busy={download.pending}>
                <DownloadIcon /> 开始下载
              </BusyLabel>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
