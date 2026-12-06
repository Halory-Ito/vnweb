'use client'

import { ArrowUpRightIcon, DownloadIcon, RefreshCwIcon } from 'lucide-react'

import { useProjectUpdate } from '../hooks/use-project-update'
import { ProjectUpdateNotesDialog } from './project-update-notes-dialog'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

export function ProjectUpdateControls() {
  const { check, isError, isPending, release, statusText } = useProjectUpdate()

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:justify-end">
      <Button type="button" variant="outline" size="sm" disabled={isPending} onClick={check}>
        {isPending ? (
          <Spinner data-icon="inline-start" aria-hidden="true" />
        ) : (
          <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
        )}
        {isPending ? '检查中' : '检查更新'}
      </Button>
      <span role="status" className={cn('text-sm empty:absolute', isError && 'text-destructive')}>
        {statusText}
      </span>
      {release && (
        <>
          <a
            href={release.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-sm underline-offset-4 hover:underline"
          >
            <span>{release.version}</span>
            <ArrowUpRightIcon
              aria-hidden="true"
              className="text-muted-foreground size-3.5 shrink-0"
            />
          </a>
          {release.notes && (
            <ProjectUpdateNotesDialog
              version={release.version}
              notes={release.notes}
              url={release.url}
              downloadUrl={release.status === 'available' ? release.downloadUrl : undefined}
            />
          )}
          {release.status === 'available' && release.downloadUrl && (
            <Button type="button" variant="outline" size="sm" asChild>
              <a href={release.downloadUrl} target="_blank" rel="noreferrer">
                <DownloadIcon data-icon="inline-start" aria-hidden="true" />
                下载安装包
              </a>
            </Button>
          )}
        </>
      )}
    </div>
  )
}
