import { useState } from 'react'

import { normalizeScanGameId } from '../lib/scan-correction'

import type { ScanCorrection, ScanErrorItem } from '../types'

export function useScanCorrection(item: ScanErrorItem, provider: string | undefined) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<ScanCorrection['mode']>('keyword')
  const [keyword, setKeyword] = useState('')
  const [externalId, setExternalId] = useState('')
  const byId = mode === 'externalId'
  const value = byId ? externalId : keyword
  const invalidId = Boolean(
    byId && provider && value.trim() && !normalizeScanGameId(provider, value.trim()),
  )
  function onOpenChange(next: boolean) {
    if (next) {
      setKeyword(item.directory.split(/[\\/]/).filter(Boolean).at(-1) ?? '')
      setExternalId('')
      setMode('keyword')
    }
    setOpen(next)
  }
  return {
    open,
    onOpenChange,
    mode,
    setMode,
    value,
    setValue: byId ? setExternalId : setKeyword,
    invalidId,
  }
}
