'use client'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { useCharacterDownload } from '../hooks/use-character-download'
import { getProviderDisplayName, getScanErrorMessage, pickScanDirectory } from '../lib/scan-helpers'

import type { ScannerFormValues, ScannerItem } from '../types'

type UseScannerFormParams = {
  mode: 'create' | 'edit'
  initialScanner: ScannerItem | null
  enabledProviders: Array<{ id: string; name: string }>
  onSubmit: (values: ScannerFormValues) => void
}

export function useScannerForm({
  mode,
  initialScanner,
  enabledProviders,
  onSubmit,
}: UseScannerFormParams) {
  const defaultProviderId = enabledProviders[0]?.id ?? ''
  const [directory, setDirectory] = useState(
    mode === 'edit' ? (initialScanner?.directory ?? '') : '',
  )
  const [provider, setProvider] = useState(
    mode === 'edit' && initialScanner?.provider !== 'local'
      ? (initialScanner?.provider ?? defaultProviderId)
      : defaultProviderId,
  )
  const canDownload = useCharacterDownload()
  const canDownloadCharacters = canDownload(provider)
  const [scanMode, setScanMode] = useState(
    mode === 'edit' ? String(initialScanner?.scanMode ?? 0) : '0',
  )
  const [excludeDirs, setExcludeDirs] = useState(
    mode === 'edit' ? (initialScanner?.excludeDirs ?? '') : '',
  )
  const [downloadCharacters, setDownloadCharacters] = useState(
    mode === 'edit' ? Boolean(initialScanner?.downloadCharacters) : false,
  )
  const [isPicking, setIsPicking] = useState(false)

  const enabledProviderIds = new Set(enabledProviders.map((item) => item.id))
  const providerOptions: Array<{ id: string; name: string; disabled?: boolean }> = [
    ...enabledProviders,
    ...(provider && !enabledProviderIds.has(provider)
      ? [{ id: provider, name: `${getProviderDisplayName(provider)}（已停用）`, disabled: true }]
      : []),
  ]

  const handlePickDirectory = async () => {
    setIsPicking(true)
    try {
      const picked = await pickScanDirectory('选择扫描目录')
      if (picked) {
        setDirectory(picked)
      }
    } catch (error) {
      toast.error(getScanErrorMessage(error, '选择目录失败'))
    } finally {
      setIsPicking(false)
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmedDirectory = directory.trim()
    if (!trimmedDirectory) {
      toast.error('请填写扫描目录路径')
      return
    }
    if (!provider || !enabledProviderIds.has(provider)) {
      toast.error('请在「设置 → 平台 → 游戏资料」中启用并选择有效数据源')
      return
    }

    const parsedMode = Number(scanMode)
    if (!Number.isInteger(parsedMode) || (parsedMode !== 0 && parsedMode !== 1)) {
      toast.error('请选择有效的扫描模式')
      return
    }

    onSubmit({
      directory: trimmedDirectory,
      provider,
      scanMode: parsedMode,
      excludeDirs: excludeDirs.trim(),
      downloadCharacters: canDownloadCharacters && downloadCharacters,
    })
  }

  return {
    directory,
    setDirectory,
    provider,
    setProvider,
    scanMode,
    setScanMode,
    excludeDirs,
    setExcludeDirs,
    downloadCharacters,
    setDownloadCharacters,
    canDownloadCharacters: canDownloadCharacters,
    isPicking,
    providerOptions,
    handlePickDirectory,
    handleSubmit,
  }
}
