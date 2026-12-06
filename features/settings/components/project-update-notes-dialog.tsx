'use client'

import { ArrowUpRightIcon, DownloadIcon, FileTextIcon } from 'lucide-react'
import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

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

const releaseMarkdownComponents: Components = {
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="underline underline-offset-4 hover:opacity-80"
    >
      {children}
    </a>
  ),
  h1: ({ children }) => (
    <h3 className="mt-4 mb-2 text-base font-semibold first:mt-0">{children}</h3>
  ),
  h2: ({ children }) => <h4 className="mt-4 mb-2 text-sm font-semibold first:mt-0">{children}</h4>,
  h3: ({ children }) => <h5 className="mt-3 mb-1.5 text-sm font-medium first:mt-0">{children}</h5>,
  p: ({ children }) => <p className="mb-2 leading-6 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>,
  li: ({ children }) => <li className="leading-6 wrap-anywhere">{children}</li>,
}

type ProjectUpdateNotesDialogProps = {
  version: string
  notes: string
  url: string
  downloadUrl?: string
}

export function ProjectUpdateNotesDialog({
  version,
  notes,
  url,
  downloadUrl,
}: ProjectUpdateNotesDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <FileTextIcon data-icon="inline-start" aria-hidden="true" />
          更新说明
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{version} 更新说明</DialogTitle>
          <DialogDescription className="sr-only">查看最新发布版本的更新内容</DialogDescription>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto pr-1 text-sm">
          <Markdown remarkPlugins={[remarkGfm]} components={releaseMarkdownComponents}>
            {notes}
          </Markdown>
        </div>
        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <Button type="button" variant="outline" size="sm" asChild className="w-full sm:w-auto">
            <a href={url} target="_blank" rel="noreferrer">
              查看发布页
              <ArrowUpRightIcon data-icon="inline-end" aria-hidden="true" />
            </a>
          </Button>
          {downloadUrl && (
            <Button type="button" variant="outline" size="sm" asChild className="w-full sm:w-auto">
              <a href={downloadUrl} target="_blank" rel="noreferrer">
                <DownloadIcon data-icon="inline-start" aria-hidden="true" />
                下载安装包
              </a>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
