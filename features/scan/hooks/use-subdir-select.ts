'use client'

import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { getScanErrorMessage } from '../lib/scan-helpers'
import { getScannerSubdirsApi } from '../scan-api'

export function useSubdirSelect(scannerId: number) {
  const [filterText, setFilterText] = useState('')
  const [customSelected, setCustomSelected] = useState<Set<string> | null>(null)

  const subdirsQuery = useQuery({
    queryKey: ['scan', 'subdirs', scannerId],
    queryFn: () => getScannerSubdirsApi(scannerId),
    enabled: scannerId > 0,
  })

  const subdirs = useMemo(() => subdirsQuery.data?.subdirs ?? [], [subdirsQuery.data])

  const selectedPaths = useMemo(() => {
    if (customSelected !== null) {
      return customSelected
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

  const countLabel = normalizedFilter
    ? `已选 ${selectedPaths.size} / 共 ${subdirs.length}（匹配 ${filteredSubdirs.length}）`
    : `已选 ${selectedPaths.size} / 共 ${subdirs.length}`

  return {
    filterText,
    setFilterText,
    normalizedFilter,
    filteredSubdirs,
    selectedPaths,
    countLabel,
    isLoading: subdirsQuery.isLoading,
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
