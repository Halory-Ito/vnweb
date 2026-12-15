'use client'

import { ArrowUpIcon, ChevronRightIcon, FileIcon, RefreshCwIcon } from 'lucide-react'

import { useSubdirSelect } from '../hooks/use-subdir-select'
import { ScanFolderRow } from './scan-folder-row'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'

import type { ScannerItem } from '../types'

type Props = {
  scanner: ScannerItem
  onBack: () => void
  onStop?: () => void
  disabled: boolean
  onStart: (id: number, paths: string[], folder?: string) => void
}

export function ScanSubdirs({ scanner, disabled, onStart, onBack, onStop }: Props) {
  const state = useSubdirSelect(scanner.id, scanner)
  const selected = state.selectedPaths
  const visible = state.filteredSubdirs
  const { segments, navigate, directory, executable } = state
  const current = !selected.size && directory && executable
  const allChecked = visible.length > 0 && visible.every((item) => selected.has(item.path))
  const someChecked = visible.some((item) => selected.has(item.path))
  return (
    <section aria-label="游戏目录" className="space-y-3">
      <nav aria-label="目录路径" className="flex flex-wrap items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          aria-label={segments.length ? '返回上级目录' : '返回扫描目录列表'}
          title={segments.length ? '返回上级目录' : '返回扫描目录列表'}
          onClick={() => (segments.length ? navigate(segments.slice(0, -1)) : onBack())}
        >
          <ArrowUpIcon aria-hidden="true" />
        </Button>
        {[scanner.directory, ...segments].map((name, index) => (
          <div key={index} className="flex max-w-full min-w-0 items-center gap-1">
            {index > 0 && (
              <ChevronRightIcon
                aria-hidden="true"
                className="text-muted-foreground size-4 shrink-0"
              />
            )}
            <Button
              variant="ghost"
              className="min-w-0 px-2"
              title={name}
              aria-current={index === segments.length ? 'location' : undefined}
              onClick={() => navigate(segments.slice(0, index))}
            >
              <span className="truncate">{name}</span>
            </Button>
          </div>
        ))}
      </nav>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="search"
          placeholder="搜索游戏目录"
          aria-label="搜索游戏目录"
          className="min-w-36 flex-1 sm:max-w-xs"
          value={state.filterText}
          onChange={(event) => state.setFilterText(event.target.value)}
        />
        <Button
          variant="outline"
          size="icon"
          aria-label="刷新游戏目录"
          title="刷新游戏目录"
          disabled={state.isFetching}
          onClick={state.refetch}
        >
          <RefreshCwIcon
            aria-hidden="true"
            className={state.isFetching ? 'motion-safe:animate-spin' : undefined}
          />
        </Button>
        {onStop ? (
          <Button variant="outline" className="w-full sm:ml-auto sm:w-auto" onClick={onStop}>
            停止扫描
          </Button>
        ) : (
          <Button
            variant="outline"
            className="w-full sm:ml-auto sm:w-auto"
            disabled={disabled || (!selected.size && !current) || state.isFetching || state.isError}
            onClick={() =>
              onStart(
                scanner.id,
                current && directory ? [directory] : Array.from(selected),
                state.folder,
              )
            }
          >
            {current ? '扫描当前目录' : '扫描选中目录'}
            {selected.size > 0 && `（${selected.size}）`}
          </Button>
        )}
      </div>
      {state.isLoading ? (
        <div role="status" aria-label="加载游戏目录" className="grid gap-2 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-9" />
          ))}
        </div>
      ) : state.isError ? (
        <p role="alert" className="text-destructive text-sm">
          {state.errorMessage}
        </p>
      ) : (
        <>
          {executable && (
            <div className="flex items-center gap-2 text-sm">
              <FileIcon aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate" title={executable}>
                {executable}
              </span>
            </div>
          )}
          {visible.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <label className="flex items-center gap-2">
                <Checkbox
                  disabled={!visible.length}
                  checked={allChecked || (someChecked ? 'indeterminate' : false)}
                  onCheckedChange={(checked) =>
                    checked ? state.selectFiltered() : state.deselectFiltered()
                  }
                />
                {state.normalizedFilter ? '全选匹配' : '全选'}
              </label>
              <span className="text-muted-foreground tabular-nums" aria-live="polite">
                {state.countLabel}
              </span>
            </div>
          )}
          {visible.length ? (
            <div className="grid min-w-0 gap-x-4 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((item) => (
                <ScanFolderRow
                  key={item.path}
                  item={item}
                  selected={selected.has(item.path)}
                  onToggle={() => state.togglePath(item.path)}
                  onOpen={() => navigate([...segments, item.name])}
                />
              ))}
            </div>
          ) : executable && !state.normalizedFilter ? null : (
            <p className="text-muted-foreground py-4 text-center text-sm">
              {state.normalizedFilter ? '没有匹配的目录' : '暂无子目录'}
            </p>
          )}
        </>
      )}
    </section>
  )
}
