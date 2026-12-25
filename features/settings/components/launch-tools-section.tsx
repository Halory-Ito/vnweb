'use client'

import { PlusIcon, RotateCcwIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'

import { useLaunchToolsSettings } from '../hooks/use-launch-tools-settings'
import { LaunchToolCard } from './launch-tool-card'
import { LaunchToolEditor } from './launch-tool-editor'
import { LaunchToolsManager } from './launch-tools-manager'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

export function LaunchToolsSection() {
  const reduced = useReducedMotion()
  const { items, query, drag, editor, setEditor, busy, save, removing, setRemoving, canRestore } =
    useLaunchToolsSettings()

  return (
    <section
      aria-labelledby="launch-tools-title"
      className="dark:border-input dark:bg-input/20 flex flex-col gap-4 rounded-xl border p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="launch-tools-title" className="text-base font-semibold">
          联动启动软件
        </h2>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {!!items.length && (
            <LaunchToolsManager
              items={items}
              busy={!query.data || busy}
              edit={setEditor}
              remove={setRemoving}
            />
          )}
          {canRestore && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => save({ restoreBuiltins: true })}
            >
              <RotateCcwIcon />
              恢复内置软件
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!query.data || busy}
            onClick={() => setEditor('new')}
          >
            <PlusIcon />
            添加软件
          </Button>
        </div>
      </div>
      {removing && (
        <AlertDialog
          open
          onOpenChange={(open) => {
            if (!open && !busy) setRemoving(null)
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="wrap-anywhere">
                删除「{removing.name}」？
              </AlertDialogTitle>
              <AlertDialogDescription>
                将清除该软件的联动配置，不会删除本机文件。
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={busy}>取消</AlertDialogCancel>
              <Button
                type="button"
                variant="destructive"
                disabled={busy}
                onClick={() => save({ remove: removing.id })}
              >
                确认删除
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      {editor && (
        <LaunchToolEditor initial={editor} busy={busy} save={save} close={() => setEditor(null)} />
      )}
      {query.isLoadingError ? (
        <Button variant="outline" onClick={() => void query.refetch()}>
          读取失败，重试
        </Button>
      ) : (
        <div
          {...drag.handlers}
          className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] gap-3 select-none"
        >
          {items.map((tool) =>
            query.isLoading ? (
              <Skeleton key={tool.id} className="aspect-square w-full rounded-xl" />
            ) : (
              <motion.div
                key={tool.id}
                layout={!reduced && drag.preview?.active !== tool.id ? 'position' : false}
                transition={{ layout: { type: 'spring', stiffness: 520, damping: 40 } }}
                className="data-placeholder:bg-muted/50 min-w-0 rounded-xl data-placeholder:*:opacity-0"
                data-placeholder={drag.preview?.active === tool.id ? '' : undefined}
              >
                <LaunchToolCard
                  tool={tool}
                  busy={busy}
                  toggle={(enabled) => save({ id: tool.id, enabled })}
                />
              </motion.div>
            ),
          )}
        </div>
      )}
    </section>
  )
}
