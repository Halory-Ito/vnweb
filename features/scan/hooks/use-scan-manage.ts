'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { getOverallScanSummary, getScanErrorMessage } from '../lib/scan-helpers'
import {
  createScannerApi,
  deleteScanErrorApi,
  deleteScannerApi,
  getScanErrorsApi,
  getScanSettingsApi,
  getScannerListApi,
  updateScanSettingsApi,
  updateScannerApi,
} from '../scan-api'
import { useScanReview } from './use-scan-review'
import { useMetadataProviders } from '@/hooks/use-metadata-providers'

import type { ScannerFormValues, ScannerItem } from '../types'

export function useScanManage() {
  const queryClient = useQueryClient()
  const { enabledProviders: options } = useMetadataProviders()
  const enabledProviders = useMemo(
    () => options.map(({ value, label }) => ({ id: value, name: label })),
    [options],
  )

  const [localScanningIds, setLocalScanningIds] = useState<number[]>([])
  const [formDialog, setFormDialog] = useState<{
    open: boolean
    mode: 'create' | 'edit'
    scanner: ScannerItem | null
  }>({ open: false, mode: 'create', scanner: null })
  const [deleteTarget, setDeleteTarget] = useState<ScannerItem | null>(null)
  const [failedDialogOpen, setFailedDialogOpen] = useState(false)
  const [globalSettingOpen, setGlobalSettingOpen] = useState(false)
  const [subdirScannerId, setSubdirScannerId] = useState<number | null>(null)

  const scannersQuery = useQuery({
    queryKey: ['scan', 'scanners'],
    queryFn: getScannerListApi,
    refetchInterval: (query) => {
      const list = query.state.data?.scanners ?? []
      const hasRemoteRunning = list.some((item) => item.isRunning)
      return hasRemoteRunning || localScanningIds.length > 0 ? 1000 : false
    },
  })

  const errorsQuery = useQuery({
    queryKey: ['scan', 'errors'],
    queryFn: getScanErrorsApi,
  })

  const settingsQuery = useQuery({
    queryKey: ['scan', 'settings'],
    queryFn: getScanSettingsApi,
  })

  const scanners = useMemo(() => scannersQuery.data?.scanners ?? [], [scannersQuery.data])
  const totalGameCount = scannersQuery.data?.totalGameCount ?? 0
  const failedItems = useMemo(() => errorsQuery.data ?? [], [errorsQuery.data])
  const excludePaths = useMemo(() => settingsQuery.data?.excludePaths ?? [], [settingsQuery.data])

  const activeScanningIds = useMemo(() => {
    const next = new Set(localScanningIds)
    for (const item of scanners) {
      if (item.isRunning) {
        next.add(item.id)
      }
    }
    return next
  }, [localScanningIds, scanners])

  const summary = useMemo(
    () => getOverallScanSummary(scanners, activeScanningIds),
    [scanners, activeScanningIds],
  )

  const invalidateAfterScan = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['scan', 'scanners'] }),
      queryClient.invalidateQueries({ queryKey: ['scan', 'errors'] }),
      queryClient.invalidateQueries({ queryKey: ['game'] }),
      queryClient.invalidateQueries({ queryKey: ['game-cards'] }),
      queryClient.invalidateQueries({ queryKey: ['game-sidebar'] }),
      queryClient.invalidateQueries({ queryKey: ['game-characters'] }),
      queryClient.invalidateQueries({ queryKey: ['character-folders'] }),
      queryClient.invalidateQueries({ queryKey: ['character-folder'] }),
    ])
  }, [queryClient])

  const saveScannerMutation = useMutation({
    mutationFn: async (values: ScannerFormValues) => {
      if (formDialog.mode === 'edit' && formDialog.scanner) {
        return updateScannerApi(formDialog.scanner.id, values)
      }
      return createScannerApi(values)
    },
    onSuccess: async () => {
      const isEdit = formDialog.mode === 'edit'
      setFormDialog({ open: false, mode: 'create', scanner: null })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['scan', 'scanners'] }),
        queryClient.invalidateQueries({ queryKey: ['scan', 'errors'] }),
      ])
      toast.success(isEdit ? '扫描目录已更新' : '扫描目录已保存')
    },
    onError: (error) => {
      toast.error(getScanErrorMessage(error, '保存扫描目录失败'))
    },
  })

  const deleteScannerMutation = useMutation({
    mutationFn: (id: number) => deleteScannerApi(id),
    onSuccess: async () => {
      setDeleteTarget(null)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['scan', 'scanners'] }),
        queryClient.invalidateQueries({ queryKey: ['scan', 'errors'] }),
      ])
      toast.success('已删除扫描目录')
    },
    onError: (error) => {
      toast.error(getScanErrorMessage(error, '删除扫描目录失败'))
    },
  })

  const saveSettingsMutation = useMutation({
    mutationFn: (nextExcludePaths: string[]) =>
      updateScanSettingsApi({ excludePaths: nextExcludePaths }),
    onSuccess: async (saved) => {
      queryClient.setQueryData(['scan', 'settings'], saved)
      setGlobalSettingOpen(false)
      toast.success('全局设置已保存')
    },
    onError: (error) => {
      toast.error(getScanErrorMessage(error, '保存全局设置失败'))
    },
  })

  const deleteErrorMutation = useMutation({
    mutationFn: (id?: number) => deleteScanErrorApi(id),
    onSuccess: async (_data, id) => {
      await queryClient.invalidateQueries({ queryKey: ['scan', 'errors'] })
      toast.success(id !== undefined ? '已移除该失败记录' : '已清空失败列表')
    },
    onError: (error) => {
      toast.error(getScanErrorMessage(error, '清理失败记录失败'))
    },
  })

  const readyScanners = useMemo(
    () => scanners.filter((item) => enabledProviders.some((p) => p.id === item.provider)),
    [scanners, enabledProviders],
  )
  const readyIds = useMemo(() => new Set(readyScanners.map((item) => item.id)), [readyScanners])
  const review = useScanReview({
    scanners: readyScanners,
    failedItems,
    busy: activeScanningIds.size > 0,
    setLocalScanningIds,
    setFailedDialogOpen,
    invalidateAfterScan,
  })

  const openCreateDialog = useCallback(() => {
    setFormDialog({ open: true, mode: 'create', scanner: null })
  }, [])

  const openEditDialog = useCallback(
    (id: number) => {
      const target = scanners.find((item) => item.id === id) ?? null
      if (!target) return
      setFormDialog({ open: true, mode: 'edit', scanner: target })
    },
    [scanners],
  )

  const openDeleteDialog = useCallback(
    (id: number) => {
      const target = scanners.find((item) => item.id === id) ?? null
      setDeleteTarget(target)
    },
    [scanners],
  )

  const openSubdirDialog = useCallback((id: number) => {
    setSubdirScannerId(id)
  }, [])

  return {
    scanners,
    readyIds,
    totalGameCount,
    failedItems,
    excludePaths,
    enabledProviders,
    activeScanningIds,
    summary,
    isLoadingScanners: scannersQuery.isPending,
    isScannersError: scannersQuery.isLoadingError,
    scannersErrorMessage: scannersQuery.error
      ? getScanErrorMessage(scannersQuery.error, '加载扫描目录失败')
      : '',
    isLoadingErrors: errorsQuery.isPending,
    isErrorsError: errorsQuery.isLoadingError,
    isLoadingSettings: settingsQuery.isPending,
    isSettingsError: settingsQuery.isLoadingError,
    refetchSettings: () => void settingsQuery.refetch(),
    ...review,
    isSavingScanner: saveScannerMutation.isPending,
    isDeletingScanner: deleteScannerMutation.isPending,
    isSavingSettings: saveSettingsMutation.isPending,
    isDeletingError: deleteErrorMutation.isPending,
    formDialog,
    setFormDialog,
    deleteTarget,
    setDeleteTarget,
    failedDialogOpen,
    setFailedDialogOpen,
    globalSettingOpen,
    setGlobalSettingOpen,
    subdirScannerId,
    setSubdirScannerId,
    refetchScanners: () => void scannersQuery.refetch(),
    refetchErrors: () => void errorsQuery.refetch(),
    openCreateDialog,
    openEditDialog,
    openDeleteDialog,
    openSubdirDialog,
    saveScanner: (values: ScannerFormValues) => saveScannerMutation.mutate(values),
    confirmDeleteScanner: () => {
      if (deleteTarget) {
        deleteScannerMutation.mutate(deleteTarget.id)
      }
    },
    saveGlobalSettings: (nextPaths: string[]) => saveSettingsMutation.mutate(nextPaths),
    deleteScanError: (id?: number) => deleteErrorMutation.mutate(id),
  }
}
