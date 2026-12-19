import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

const labels = new Map(
  Object.entries({
    title: '标题',
    id: '视频 ID',
    extractor: '平台',
    uploader: '上传者',
    duration_string: '时长',
    resolution: '分辨率',
    webpage_url: '视频页面',
    thumbnail: '封面',
    description: '简介',
    formats: '可用格式',
    requested_formats: '选中格式',
    subtitles: '字幕',
    automatic_captions: '自动字幕',
    thumbnails: '全部封面',
    chapters: '章节',
    tags: '标签',
    categories: '分类',
    channel: '频道',
    upload_date: '上传日期',
    view_count: '播放量',
    like_count: '点赞数',
    comment_count: '评论数',
    duration: '时长（秒）',
    url: '媒体地址',
    format: '格式',
    format_id: '格式 ID',
    ext: '扩展名',
    width: '宽度',
    height: '高度',
    fps: '帧率',
    vcodec: '视频编码',
    acodec: '音频编码',
    filesize: '大小（字节）',
    http_headers: '请求头',
    fragments: '分片',
  }),
)
const priority = Array.from(labels.keys())

function Field({ name, value }: { name: string; value: unknown }) {
  const [open, setOpen] = useState(false)
  const label = labels.get(name) ?? name
  if (value !== null && typeof value === 'object') {
    const count = Array.isArray(value) ? value.length : Object.keys(value).length
    if (count) {
      const summary = Array.isArray(value) ? null : (value as Record<string, unknown>)
      const hint = summary?.format ?? summary?.title ?? summary?.resolution
      return (
        <details
          className="min-w-0 border-b py-2"
          onToggle={(event) => setOpen(event.currentTarget.open)}
        >
          <summary className="cursor-pointer text-sm font-medium wrap-anywhere">
            {label}（{count}）{typeof hint === 'string' ? hint : ''}
          </summary>
          {open && (
            <div className="mt-3 min-w-0 border-l pl-2 sm:pl-4">
              <Fields data={value} />
            </div>
          )}
        </details>
      )
    }
  }
  const text =
    value === null ? 'null' : typeof value === 'object' ? JSON.stringify(value) : String(value)
  return (
    <label className="grid min-w-0 items-start gap-1.5 text-sm sm:grid-cols-[minmax(0,30%)_minmax(0,1fr)] sm:gap-4">
      <span title={name} className="wrap-anywhere sm:pt-2">
        {label}
      </span>
      {text.length > 65 || text.includes('\n') ? (
        <Textarea readOnly value={text} className="max-h-40 min-w-0 wrap-anywhere" />
      ) : (
        <Input readOnly value={text} className="h-9 min-w-0" />
      )}
    </label>
  )
}

function Fields({ data, root = false }: { data: object; root?: boolean }) {
  const [limit, setLimit] = useState(30)
  const array = Array.isArray(data)
  const keys = array ? [] : Object.keys(data)
  const count = array ? data.length : keys.length
  if (root)
    keys.sort(
      (a, b) =>
        (labels.has(a) ? priority.indexOf(a) : Infinity) -
        (labels.has(b) ? priority.indexOf(b) : Infinity),
    )
  return (
    <div className="min-w-0 space-y-3">
      {Array.from({ length: Math.min(count, root ? count : limit) }, (_, i) => {
        const key = array ? String(i) : keys[i]
        return (
          <Field
            key={key}
            name={array ? '第 ' + (i + 1) + ' 项' : key}
            value={(data as Record<string, unknown>)[key]}
          />
        )
      })}
      {!root && count > limit && (
        <Button type="button" variant="outline" onClick={() => setLimit(limit + 30)}>
          显示更多（剩余 {count - limit} 项）
        </Button>
      )}
    </div>
  )
}

export function VideoProbeDialog({
  result,
  onClose,
}: {
  result: Record<string, unknown>
  onClose: () => void
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[85dvh] grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] overflow-hidden p-4 sm:max-w-3xl sm:p-6"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          ;(event.currentTarget as HTMLElement)?.querySelector('form')?.focus()
        }}
      >
        <DialogHeader>
          <DialogTitle>视频解析结果</DialogTitle>
        </DialogHeader>
        <form
          tabIndex={-1}
          className="min-h-0 overflow-y-auto overscroll-contain px-1 py-1 outline-none"
          onSubmit={(e) => e.preventDefault()}
        >
          <Fields data={result} root />
        </form>
      </DialogContent>
    </Dialog>
  )
}
