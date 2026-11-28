'use client'

import { useState, type KeyboardEvent } from 'react'
import { toast } from 'sonner'

import { getScanErrorMessage, pickScanDirectory } from '../lib/scan-helpers'

export function useGlobalExcludeSettings(excludePaths: string[]) {
  const [inputValue, setInputValue] = useState('')
  const [draftPaths, setDraftPaths] = useState<string[]>(excludePaths)
  const [isPicking, setIsPicking] = useState(false)

  const appendExcludePath = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) {
      return
    }
    setDraftPaths((prev) => {
      const exists = prev.some((item) => item.toLowerCase() === trimmed.toLowerCase())
      return exists ? prev : [...prev, trimmed]
    })
  }

  const handleAdd = () => {
    appendExcludePath(inputValue)
    setInputValue('')
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      handleAdd()
    }
  }

  const handlePickDirectory = async () => {
    setIsPicking(true)
    try {
      const picked = await pickScanDirectory('选择排除目录')
      if (picked) {
        appendExcludePath(picked)
      }
    } catch (error) {
      toast.error(getScanErrorMessage(error, '选择目录失败'))
    } finally {
      setIsPicking(false)
    }
  }

  const handleRemove = (target: string) => {
    setDraftPaths((prev) => prev.filter((item) => item !== target))
  }

  return {
    inputValue,
    setInputValue,
    draftPaths,
    isPicking,
    handleAdd,
    handleKeyDown,
    handlePickDirectory,
    handleRemove,
  }
}
