'use client'

import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { getScanErrorMessage } from '../lib/scan-helpers'
import { getScannerSubdirsApi } from '../scan-api'

import type { ScannerItem } from '../types'

export function useSubdirSelect(scannerId: number, inlineScanner?: ScannerItem) {
  const [segments, setSegments] = useState<string[]>([])
  const folder = inlineScanner ? segments.join('/') : undefined
  const [filterText, setFilterText] = useState('')
  const [customSelected, setCustomSelected] = useState<Set<string> | null>(() =>
    inlineScanner ? new Set() : null,
  )

  const subdirsQuery = useQuery({
    queryKey: [
      'scan',
      'subdirs',
      scannerId,
      folder,
      inlineScanner?.directory,
      inlineScanner?.scanMode,
      inlineScanner?.excludeDirs,
    ],
    queryFn: () => getScannerSubdirsApi(scannerId, folder),
    enabled: scannerId > 0,
    refetchOnWindowFocus: false,
    retry: false,
  })

  const subdirs = useMemo(() => subdirsQuery.data?.subdirs ?? [], [subdirsQuery.data])

  const selectedPaths = useMemo(() => {
    if (customSelected !== null) {
      return new Set(
        subdirs.filter((item) => customSelected.has(item.path)).map((item) => item.path),
      )
    }
    return new Set(subdirs.map((item) => item.path))
  }, [customSelected, subdirs])

  const normalizedFilter = filterText.trim().toLowerCase()
  const filteredSubdirs = useMemo(() => {
    if (!normalizedFilter) {
      return subdirs
    }
    return subdirs.filter((item) => item.name.toLowerCase().includes(normalizedFilter))
  }, [normalizedFilter, subdirs])

  const togglePath = (targetPath: string) => {
    const next = new Set(selectedPaths)
    if (next.has(targetPath)) {
      next.delete(targetPath)
    } else {
      next.add(targetPath)
    }
    setCustomSelected(next)
  }

  const selectFiltered = () => {
    const next = new Set(selectedPaths)
    for (const item of filteredSubdirs) {
      next.add(item.path)
    }
    setCustomSelected(next)
  }

  const deselectFiltered = () => {
    const next = new Set(selectedPaths)
    for (const item of filteredSubdirs) {
      next.delete(item.path)
    }
    setCustomSelected(next)
  }

  function navigate(next: string[]) {
    setSegments(next)
    setFilterText('')
    setCustomSelected(new Set())
  }
  const countLabel = normalizedFilter
    ? `已选 ${selectedPaths.size} / 共 ${subdirs.length}（匹配 ${filteredSubdirs.length}）`
    : `已选 ${selectedPaths.size} / 共 ${subdirs.length}`

  return {
    segments,
    folder,
    navigate,
    directory: subdirsQuery.data?.directory,
    executable: subdirsQuery.data?.executable,
    filterText,
    setFilterText,
    normalizedFilter,
    filteredSubdirs,
    selectedPaths,
    countLabel,
    isLoading: subdirsQuery.isLoading,
    isFetching: subdirsQuery.isFetching,
    isError: subdirsQuery.isError,
    errorMessage: subdirsQuery.error
      ? getScanErrorMessage(subdirsQuery.error, '加载子目录失败')
      : '',
    refetch: () => void subdirsQuery.refetch(),
    togglePath,
    selectFiltered,
    deselectFiltered,
  }
}
