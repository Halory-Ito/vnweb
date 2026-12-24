'use client'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { cleanBindings, type Binding } from '../lib/capture-hotkeys'
import {
  defaults,
  effectiveSettings,
  readSettings,
  type CaptureSettings,
} from '../lib/capture-settings'
const hotkeyKey = 'vnweb.capture.buttons.v1'
const key = 'vnweb.capture.settings.v1'
export function useCaptureSettings() {
  const [bindings, setBindings] = useState<Binding[]>([])
  const [value, setValue] = useState(defaults)
  useEffect(() => {
    try {
      setValue(readSettings(localStorage.getItem(key)))
      setBindings(cleanBindings(JSON.parse(localStorage.getItem(hotkeyKey) ?? '{}')))
    } catch {
      toast.warning('无法读取捕获设置，已使用默认值')
    }
  }, [])
  function save(next: CaptureSettings) {
    setValue(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      toast.error('设置仅在本次页面有效，无法写入本地存储')
    }
  }
  function saveKeys(next: Binding[]) {
    setBindings(next)
    try {
      localStorage.setItem(hotkeyKey, JSON.stringify(next))
    } catch {
      toast.error('组合键无法保存到本地')
    }
  }
  const settings = useMemo(() => effectiveSettings(value), [value])
  return {
    settings,
    bindings,
    saveKeys,
    reset: () => {
      save(defaults)
      saveKeys([])
    },
    change: (field: keyof CaptureSettings, item: string) => {
      if (item) save({ ...value, [field]: item })
    },
  }
}
