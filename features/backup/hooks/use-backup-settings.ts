'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { toast } from 'sonner'

import { selectDirectory } from '@/api'
import {
  backupRestoreStatusQueryKey,
  getBackupContentConfigApi,
  getBackupRestoreStatusApi,
  getGameSaveConfigApi,
  importBackupApi,
  updateBackupContentConfigApi,
  updateGameSaveConfigApi,
  type GameSaveConfig,
} from '@/features/backup/sync-server-api'
import { DEFAULT_BACKUP_CONTENT_OPTIONS } from '@/lib/backup-content'
import { isDesktopRuntime, restartDesktopServer } from '@/lib/desktop-window'
import { api } from '@/lib/request-utils'
import { saveExport } from '@/lib/save-export'

import type { BackupContentOptions } from '@/types'

export type { GameSaveConfig }

export function useBackupSettings() {
  const queryClient = useQueryClient()
  const [isExporting, setIsExporting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const importFileInputRef = useRef<HTMLInputElement>(null)
  const { data: restoreStatus } = useQuery({
    queryKey: backupRestoreStatusQueryKey,
    queryFn: async () => (await getBackupRestoreStatusApi()).data.data,
  })
  const restart = useMutation({
    mutationFn: () => restartDesktopServer('/settings/backup'),
    onError: () => toast.error('重启服务失败，请关闭并重新打开 vnweb'),
  })

  const [gameSaveDraft, setGameSaveDraft] = useState<Partial<GameSaveConfig>>({})
  const [isSavingGameSave, setIsSavingGameSave] = useState(false)

  const { data: gameSaveConfig } = useQuery({
    queryKey: ['game-save-config'],
    queryFn: async () => {
      const response = await getGameSaveConfigApi()
      return response.data.data
    },
  })

  const gameSaveEnabled = gameSaveDraft.enabled ?? gameSaveConfig?.enabled ?? false
  const gameSaveDir = gameSaveDraft.directory ?? gameSaveConfig?.directory ?? ''

  const setGameSaveEnabled = (enabled: boolean) => {
    setGameSaveDraft((prev) => ({ ...prev, enabled }))
  }

  const setGameSaveDir = (directory: string) => {
    setGameSaveDraft((prev) => ({ ...prev, directory }))
  }

  const {
    data: backupContent = DEFAULT_BACKUP_CONTENT_OPTIONS,
    isLoading: isLoadingBackupContent,
  } = useQuery({
    queryKey: ['backup-content-config'],
    queryFn: async () => {
      const response = await getBackupContentConfigApi()
      return response.data.data
    },
  })

  const updateBackupContent = async (next: BackupContentOptions) => {
    const previous =
      queryClient.getQueryData<BackupContentOptions>(['backup-content-config']) ?? backupContent
    queryClient.setQueryData(['backup-content-config'], next)
    try {
      const response = await updateBackupContentConfigApi(next)
      queryClient.setQueryData(['backup-content-config'], response.data.data)
    } catch (error) {
      queryClient.setQueryData(['backup-content-config'], previous)
      toast.error((error as Error).message || '保存备份内容配置失败')
    }
  }

  const resolveExportFileName = (headers: Record<string, string>, fallbackFileName: string) => {
    const disposition = headers['content-disposition'] || headers['Content-Disposition']
    let fileName = fallbackFileName
    if (disposition) {
      const match = disposition.match(/filename\*?=(?:UTF-8''|"?)([^";]+)/i)
      if (match?.[1]) fileName = decodeURIComponent(match[1].replace(/"/g, ''))
    }
    return fileName
  }

  const handleExport = async () => {
    setIsExporting(true)
    try {
      const response = await api.post('/settings/backup/export', null, { responseType: 'blob' })
      const fileName = resolveExportFileName(
        response.headers as Record<string, string>,
        'vnweb-backup.zip',
      )
      const saved = await saveExport(response.data, fileName)
      if (saved) toast.success('备份导出成功', { description: saved.path })
    } catch (error) {
      toast.error(typeof error === 'string' ? error : (error as Error).message || '导出备份失败')
    } finally {
      setIsExporting(false)
    }
  }

  const handleImportFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = event.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)
    setIsImporting(true)
    try {
      const response = await importBackupApi(formData)
      toast.success(response.data.message)
      await queryClient.invalidateQueries({ queryKey: backupRestoreStatusQueryKey })
    } catch (error) {
      toast.error((error as Error).message || '导入备份失败')
    } finally {
      setIsImporting(false)
      input.value = ''
    }
  }

  const handleSelectGameSaveDir = async () => {
    try {
      const directory = await selectDirectory()
      if (directory) setGameSaveDir(directory)
    } catch {
      toast.error('选择目录失败')
    }
  }

  const handleSaveGameSaveConfig = async () => {
    setIsSavingGameSave(true)
    try {
      const response = await updateGameSaveConfigApi({
        enabled: gameSaveEnabled,
        directory: gameSaveDir,
      })
      queryClient.setQueryData(['game-save-config'], response.data.data)
      setGameSaveDraft({})
      toast.success('游戏存档配置已保存')
    } catch (error) {
      toast.error((error as Error).message || '保存配置失败')
    } finally {
      setIsSavingGameSave(false)
    }
  }

  return {
    isExporting,
    isImporting,
    restoreStatus,
    restartDesktop: isDesktopRuntime() ? restart.mutate : undefined,
    isRestarting: restart.isPending,
    importFileInputRef,
    gameSaveEnabled,
    setGameSaveEnabled,
    gameSaveDir,
    setGameSaveDir,
    isSavingGameSave,
    backupContent,
    isLoadingBackupContent,
    updateBackupContent,
    handleExport,
    handleImportFileChange,
    handleSelectGameSaveDir,
    handleSaveGameSaveConfig,
  }
}
