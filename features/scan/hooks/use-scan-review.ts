'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

import { getScanErrorMessage } from '../lib/scan-helpers'
import { discardScanApi, importScanApi, startScannerApi, stopScannerApi } from '../scan-api'

import type { ScannerItem, ScanCorrection, ScanErrorItem, ScanPreviewItem } from '../types'

type Options = {
  scanners: ScannerItem[]
  failedItems: ScanErrorItem[]
  busy: boolean
  setLocalScanningIds: (ids: number[]) => void
  setFailedDialogOpen: (open: boolean) => void
  invalidateAfterScan: () => Promise<void>
}
type Job = { id: number; selectedPaths?: string[]; folder?: string; correction?: ScanCorrection }
type Batch = { jobs: Job[]; kind: 'single' | 'all' | 'retry' }

export function useScanReview({
  scanners,
  failedItems,
  busy,
  setLocalScanningIds,
  setFailedDialogOpen,
  invalidateAfterScan,
}: Options) {
  const client = useQueryClient()
  const cancelled = useRef(false)
  const [preview, setPreview] = useState<ScanPreviewItem[]>([])
  const discard = useMutation({ mutationFn: discardScanApi })
  const close = (selected = new Set<string>()) => {
    const unused = preview.filter((item) => item.status === 'matched' && !selected.has(item.id))
    if (unused.length) discard.mutate(unused.map((item) => item.id))
    setPreview([])
  }
  const confirm = useMutation({
    mutationFn: importScanApi,
    retry: false,
    onSuccess: async (result, ids) => {
      close(new Set(ids))
      const message =
        `新增 ${result.addedCount} 款，跳过 ${result.skippedCount} 款，失败 ${result.failedCount} 款` +
        (result.characterCount ? `，下载角色 ${result.characterCount} 个` : '')
      if (result.failedCount) toast.warning(message)
      else toast.success(message)
      await invalidateAfterScan()
    },
    onError: async (error) => {
      toast.error(getScanErrorMessage(error, '导入失败，请重新扫描'))
      await invalidateAfterScan()
    },
  })
  const [batchPosition, setBatchPosition] = useState<string | null>(null)
  const scan = useMutation({
    retry: false,
    mutationFn: async ({ jobs, kind }: Batch) => {
      const items: ScanPreviewItem[] = []
      cancelled.current = false
      let completed = 0
      for (const [index, job] of jobs.entries()) {
        if (cancelled.current) break
        if (kind === 'all' && jobs.length > 1) setBatchPosition(`${index + 1}/${jobs.length}`)
        setLocalScanningIds([job.id])
        try {
          const result = await startScannerApi(job.id, {
            selectedPaths: job.selectedPaths,
            folder: job.folder,
            correction: job.correction,
          })
          if (result.aborted) {
            cancelled.current = true
            break
          }
          completed++
          for (const item of result.items) items.push(item)
        } catch (error) {
          const directory = scanners.find((item) => item.id === job.id)?.directory
          toast.error(
            [directory, getScanErrorMessage(error, '扫描失败')].filter(Boolean).join(' · '),
          )
        }
      }
      return { items, completed }
    },
    onSuccess: ({ items, completed }) => {
      if (cancelled.current) toast.info('扫描已中断')
      if (items.length) {
        setFailedDialogOpen(false)
        setPreview(items)
      } else if (completed && !cancelled.current) toast.info('未发现包含可执行文件的游戏目录')
    },
    onSettled: async () => {
      setBatchPosition(null)
      setLocalScanningIds([])
      await client.invalidateQueries({ queryKey: ['scan'] })
    },
  })
  const stop = useMutation({
    mutationFn: stopScannerApi,
    onSuccess: () => client.invalidateQueries({ queryKey: ['scan', 'scanners'] }),
    onError: (error) => toast.error(getScanErrorMessage(error, '中断扫描失败')),
  })
  function run(batch: Batch) {
    if (busy || scan.isPending || preview.length || !batch.jobs.length) return
    const jobs = batch.jobs.filter((job) => scanners.some((item) => item.id === job.id))
    if (!jobs.length) return toast.error('没有已启用数据源的扫描目录')
    scan.mutate({ ...batch, jobs })
  }
  function handleRetryFailed(single?: ScanErrorItem, correction?: ScanCorrection) {
    if (single && correction) {
      if (!single.scannerId) return
      run({
        kind: 'retry',
        jobs: [{ id: single.scannerId, selectedPaths: [single.directory], correction }],
      })
      return
    }
    const grouped = new Map<number, Set<string>>()
    for (const item of single ? [single] : failedItems) {
      if (!item.scannerId) continue
      const paths = grouped.get(item.scannerId) ?? new Set<string>()
      paths.add(item.directory)
      grouped.set(item.scannerId, paths)
    }
    const jobs = Array.from(grouped, ([id, paths]) => {
      const root = scanners.find((item) => item.id === id)?.directory.toLowerCase()
      const selectedPaths = [...paths]
      return {
        id,
        selectedPaths: selectedPaths.some((p) => p.toLowerCase() === root)
          ? undefined
          : selectedPaths,
      }
    })
    if (!jobs.length) return toast.error('没有可重试的扫描目录')
    run({ kind: 'retry', jobs })
  }
  return {
    preview,
    isImporting: confirm.isPending,
    batchPosition,
    isScanningAll: scan.isPending && scan.variables?.kind === 'all',
    isRetryingErrors: scan.isPending && scan.variables?.kind === 'retry',
    handleStartScan: (id: number, selectedPaths?: string[], folder?: string) =>
      run({ kind: 'single', jobs: [{ id, selectedPaths, folder }] }),
    handleScanAll: () => run({ kind: 'all', jobs: scanners.map(({ id }) => ({ id })) }),
    handleStopScan: (id: number) => {
      cancelled.current = true
      stop.mutate(id)
    },
    handleRetryFailed,
    cancelPreview: () => {
      if (!confirm.isPending) close()
    },
    confirmPreview: (ids: string[]) => {
      if (ids.length && !confirm.isPending) confirm.mutate(ids)
    },
  }
}

export function useScanSelection(items: ScanPreviewItem[]) {
  const selectable = useMemo(() => items.filter((item) => item.status === 'matched'), [items])
  const all = () => new Set(selectable.map((item) => item.id))
  const [selected, setSelected] = useState(all)
  const toggle = (id: string) =>
    setSelected((previous) => {
      const next = new Set(previous)
      if (!next.delete(id)) next.add(id)
      return next
    })
  const allSelected = selected.size === selectable.length
  return {
    selected,
    toggle,
    allSelected,
    canSelect: !!selectable.length,
    toggleAll: () => setSelected(allSelected ? new Set() : all()),
  }
}
