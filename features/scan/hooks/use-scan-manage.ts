'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

import { getOverallScanSummary, getScanErrorMessage } from '../lib/scan-helpers'
import {
  createScannerApi,
  deleteScanErrorApi,
  deleteScannerApi,
  getScanErrorsApi,
  getScanSettingsApi,
  getScannerListApi,
  startScannerApi,
  stopScannerApi,
  updateScanSettingsApi,
  updateScannerApi,
} from '../scan-api'
import { useEnabledPlatforms } from '@/hooks/use-enabled-platforms'
import { getAllProviders } from '@/lib/providers'

import type { ScanErrorItem, ScannerFormValues, ScannerItem } from '../types'
import type { PlatformVisibilityKey } from '@/lib/settings/platform-visibility'

export function useScanManage() {
  const queryClient = useQueryClient()
  const { isPlatformEnabled } = useEnabledPlatforms()

  const enabledProviders = useMemo(
    () =>
      getAllProviders().filter((provider) =>
        isPlatformEnabled(provider.id as PlatformVisibilityKey, 'game-metadata'),
      ),
    [isPlatformEnabled],
  )

  const [localScanningIds, setLocalScanningIds] = useState<number[]>([])
  const [isScanningAll, setIsScanningAll] = useState(false)
  const [isRetryingErrors, setIsRetryingErrors] = useState(false)
  const scanAllCancelRef = useRef(false)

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

  const addLocalScanningId = useCallback((id: number) => {
    setLocalScanningIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }, [])

  const removeLocalScanningId = useCallback((id: number) => {
    setLocalScanningIds((prev) => prev.filter((item) => item !== id))
  }, [])

  const handleStartScan = useCallback(
    async (id: number, selectedPaths?: string[]) => {
      addLocalScanningId(id)
      try {
        const result = await startScannerApi(
          id,
          selectedPaths && selectedPaths.length > 0 ? { selectedPaths } : undefined,
        )
        await invalidateAfterScan()
        const charSuffix = result.characterCount > 0 ? `，下载角色 ${result.characterCount} 个` : ''
        if (result.aborted) {
          toast.info(
            `扫描已中断：已处理 ${result.scannedCount} 个，新增 ${result.addedCount} 个${charSuffix}`,
          )
          return
        }
        const failSuffix = result.failedCount > 0 ? `，失败 ${result.failedCount} 个` : ''
        toast.success(
          `扫描完成：共 ${result.scannedCount} 个，新增 ${result.addedCount} 个，跳过 ${result.skippedCount} 个${charSuffix}${failSuffix}`,
        )
      } catch (error) {
        await invalidateAfterScan()
        toast.error(getScanErrorMessage(error, '扫描失败'))
      } finally {
        removeLocalScanningId(id)
      }
    },
    [addLocalScanningId, invalidateAfterScan, removeLocalScanningId],
  )

  const handleStopScan = useCallback(
    async (id: number) => {
      if (isScanningAll) {
        scanAllCancelRef.current = true
      }
      try {
        const result = await stopScannerApi(id)
        await queryClient.invalidateQueries({ queryKey: ['scan', 'scanners'] })
        toast.success(result.message || '扫描已中断')
      } catch (error) {
        toast.error(getScanErrorMessage(error, '中断扫描失败'))
      }
    },
    [isScanningAll, queryClient],
  )

  const handleScanAll = useCallback(async () => {
    if (scanners.length === 0 || isScanningAll || activeScanningIds.size > 0) {
      return
    }

    setIsScanningAll(true)
    scanAllCancelRef.current = false
    let totalAdded = 0
    let totalFailed = 0
    let totalCharacters = 0
    let completedDirs = 0
    let aborted = false

    for (const scanner of scanners) {
      if (scanAllCancelRef.current) {
        aborted = true
        break
      }

      addLocalScanningId(scanner.id)
      try {
        const result = await startScannerApi(scanner.id)
        totalAdded += result.addedCount
        totalFailed += result.failedCount
        totalCharacters += result.characterCount
        completedDirs += 1
        if (result.aborted) {
          aborted = true
          break
        }
      } catch (error) {
        totalFailed += 1
        toast.error(`${scanner.directory}: ${getScanErrorMessage(error, '扫描失败')}`)
      } finally {
        removeLocalScanningId(scanner.id)
      }
    }

    await invalidateAfterScan()
    setIsScanningAll(false)

    const charSuffix = totalCharacters > 0 ? `，下载角色 ${totalCharacters} 个` : ''
    if (aborted) {
      toast.info(
        `批量扫描已中断：完成 ${completedDirs} 个目录，新增 ${totalAdded} 个游戏${charSuffix}`,
      )
    } else {
      const failSuffix = totalFailed > 0 ? `，失败 ${totalFailed} 个` : ''
      toast.success(`全部扫描完成：新增 ${totalAdded} 个游戏${charSuffix}${failSuffix}`)
    }
  }, [
    activeScanningIds.size,
    addLocalScanningId,
    invalidateAfterScan,
    isScanningAll,
    removeLocalScanningId,
    scanners,
  ])

  const handleRetryFailed = useCallback(
    async (singleItem?: ScanErrorItem) => {
      if (isRetryingErrors || activeScanningIds.size > 0) {
        return
      }

      const targets = singleItem ? [singleItem] : failedItems
      if (targets.length === 0) {
        toast.error('没有失败项需要重试')
        return
      }

      const grouped = new Map<number, ScanErrorItem[]>()
      let unlinkedCount = 0
      for (const item of targets) {
        if (!item.scannerId) {
          unlinkedCount += 1
          continue
        }
        const list = grouped.get(item.scannerId) ?? []
        list.push(item)
        grouped.set(item.scannerId, list)
      }

      if (grouped.size === 0) {
        toast.error('失败项所属扫描目录已不存在，无法重试')
        return
      }

      setIsRetryingErrors(true)
      let totalAdded = 0
      let totalFailed = 0

      for (const [scannerId, items] of grouped.entries()) {
        const scanner = scanners.find((s) => s.id === scannerId)
        const paths = Array.from(new Set(items.map((item) => item.directory).filter(Boolean)))
        const containsScannerRoot =
          scanner !== undefined &&
          paths.some((p) => p.toLowerCase() === scanner.directory.toLowerCase())

        addLocalScanningId(scannerId)
        try {
          const result = await startScannerApi(
            scannerId,
            containsScannerRoot || paths.length === 0 ? undefined : { selectedPaths: paths },
          )
          totalAdded += result.addedCount
          totalFailed += result.failedCount
        } catch (error) {
          totalFailed += items.length
          toast.error(getScanErrorMessage(error, '重试扫描失败'))
        } finally {
          removeLocalScanningId(scannerId)
        }
      }

      await invalidateAfterScan()
      setIsRetryingErrors(false)

      const notes: string[] = [`新增 ${totalAdded} 个`]
      if (totalFailed > 0) notes.push(`仍失败 ${totalFailed} 个`)
      if (unlinkedCount > 0) notes.push(`跳过已删除目录 ${unlinkedCount} 条`)
      toast.success(`重试完成：${notes.join('，')}`)
    },
    [
      activeScanningIds.size,
      addLocalScanningId,
      failedItems,
      invalidateAfterScan,
      isRetryingErrors,
      removeLocalScanningId,
      scanners,
    ],
  )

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
    totalGameCount,
    failedItems,
    excludePaths,
    enabledProviders,
    activeScanningIds,
    summary,
    isLoadingScanners: scannersQuery.isLoading,
    isScannersError: scannersQuery.isError,
    scannersErrorMessage: scannersQuery.error
      ? getScanErrorMessage(scannersQuery.error, '加载扫描目录失败')
      : '',
    isLoadingErrors: errorsQuery.isLoading,
    isLoadingSettings: settingsQuery.isLoading,
    isScanningAll,
    isRetryingErrors,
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
    handleStartScan,
    handleStopScan,
    handleScanAll,
    handleRetryFailed,
  }
}
