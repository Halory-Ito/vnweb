'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { api } from '@/lib/request-utils'
import {
  DEFAULT_BACKGROUND_SETTINGS,
  getBackgroundConfigApi,
  normalizeBackgroundSettings,
  notifyBackgroundSettingsChanged,
  readBackgroundSettings,
  updateBackgroundConfigApi,
  writeBackgroundSettings,
  type BackgroundConfigApiData,
  type BackgroundSettings,
  type DeviceType,
} from '@/lib/settings/background-settings'

function toBackgroundConfigPayload(settings: BackgroundSettings): BackgroundConfigApiData {
  return {
    custom: {
      active: settings.customBackgroundEnabled,
      path: {
        pc: settings.customBackgroundImagePc,
        mobile: settings.customBackgroundImageMobile,
      },
    },
    transitionStyle: settings.transitionStyle,
    transitionDurationMs: settings.transitionDurationMs,
  }
}

export function useBackgroundEditor() {
  const queryClient = useQueryClient()
  const [settings, setSettings] = useState(DEFAULT_BACKGROUND_SETTINGS)
  const [pendingUpload, setPendingUpload] = useState<{ file: File; device: DeviceType } | null>(
    null,
  )
  const upload = useMutation({
    mutationFn: async (data: FormData) => {
      const response = await api.request<{ data: { path: string } }>({
        method: 'post',
        url: '/settings/background/upload',
        data,
      })
      return response.data.data.path
    },
  })
  const fileInputRefPc = useRef<HTMLInputElement>(null)
  const fileInputRefMobile = useRef<HTMLInputElement>(null)
  const settingsRef = useRef<BackgroundSettings>(DEFAULT_BACKGROUND_SETTINGS)
  const pendingPayloadRef = useRef<BackgroundConfigApiData | null>(null)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // 从 config.json 读取配置
  const { data: configData } = useQuery({
    queryKey: ['background-config'],
    queryFn: getBackgroundConfigApi,
  })

  // 更新 config.json 的 mutation
  const updateConfigMutation = useMutation({
    mutationFn: updateBackgroundConfigApi,
    scope: { id: 'background-config' },
    onSuccess: (response) => {
      if (response?.data) {
        queryClient.setQueryData(['background-config'], response)
      }
    },
  })
  const mutateRef = useRef(updateConfigMutation.mutate)
  mutateRef.current = updateConfigMutation.mutate

  useEffect(() => {
    const saved = readBackgroundSettings()
    settingsRef.current = saved
    setSettings(saved)
  }, [])

  // 当 config 数据加载时，同步到本地存储
  useEffect(() => {
    if (!configData?.data) return
    const config = configData.data
    const current = settingsRef.current

    const needsSync =
      config.custom.active !== current.customBackgroundEnabled ||
      config.custom.path.pc !== current.customBackgroundImagePc ||
      config.custom.path.mobile !== current.customBackgroundImageMobile ||
      config.transitionStyle !== current.transitionStyle ||
      config.transitionDurationMs !== current.transitionDurationMs

    if (needsSync) {
      const updatedSettings = normalizeBackgroundSettings({
        ...readBackgroundSettings(),
        customBackgroundEnabled: config.custom.active,
        customBackgroundImagePc: config.custom.path.pc,
        customBackgroundImageMobile: config.custom.path.mobile,
        transitionStyle: config.transitionStyle,
        transitionDurationMs: config.transitionDurationMs,
      })
      settingsRef.current = updatedSettings
      setSettings(updatedSettings)
      writeBackgroundSettings(updatedSettings)
      notifyBackgroundSettingsChanged()
    }
  }, [configData])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }
      const pending = pendingPayloadRef.current
      if (pending) {
        pendingPayloadRef.current = null
        mutateRef.current(pending)
      }
    }
  }, [])

  // 立即更新并同步到 config.json（用于非滑块类设置）
  const update = (next: Partial<BackgroundSettings>) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    pendingPayloadRef.current = null
    const normalized = normalizeBackgroundSettings({ ...readBackgroundSettings(), ...next })
    const payload = toBackgroundConfigPayload(normalized)
    settingsRef.current = normalized
    setSettings(normalized)
    writeBackgroundSettings(normalized)
    notifyBackgroundSettingsChanged()
    queryClient.setQueryData(['background-config'], { data: payload })
    mutateRef.current(payload)
  }

  // 带防抖的更新（用于滑块类设置，本地立即生效，API 防抖）
  const updateWithDebounce = (next: Partial<BackgroundSettings>) => {
    const normalized = normalizeBackgroundSettings({ ...settingsRef.current, ...next })
    const payload = toBackgroundConfigPayload(normalized)
    settingsRef.current = normalized
    setSettings(normalized)
    writeBackgroundSettings(normalized)
    notifyBackgroundSettingsChanged()
    queryClient.setQueryData(['background-config'], { data: payload })

    pendingPayloadRef.current = payload
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null
      const pending = pendingPayloadRef.current
      pendingPayloadRef.current = null
      if (pending) {
        mutateRef.current(pending)
      }
    }, 500)
  }

  const handlePickFile = (device: DeviceType) => {
    if (device === 'mobile') {
      fileInputRefMobile.current?.click()
    } else {
      fileInputRefPc.current?.click()
    }
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>, device: DeviceType) => {
    const input = event.currentTarget
    const file = event.target.files?.[0]
    if (file) setPendingUpload({ file, device })
    input.value = ''
  }

  const confirmUpload = async (name: string) => {
    if (!pendingUpload || upload.isPending) return
    const { file, device } = pendingUpload
    const formData = new FormData()
    formData.append('file', file)
    formData.append('device', device)
    formData.append('name', name)

    try {
      const uploadedPath = await upload.mutateAsync(formData)
      if (!uploadedPath) throw new Error('未获取到上传后的背景路径')

      if (device === 'mobile') {
        update({ customBackgroundImageMobile: uploadedPath })
      } else {
        update({ customBackgroundImagePc: uploadedPath })
      }

      setPendingUpload(null)
      toast.success(`${device === 'mobile' ? '移动端' : 'PC端'}背景图片上传成功`)
    } catch (error) {
      toast.error((error as Error).message || '上传背景图片失败')
    }
  }

  return {
    settings,
    isUploading: upload.isPending,
    pendingUpload,
    cancelUpload: () => setPendingUpload(null),
    confirmUpload,
    fileInputRefPc,
    fileInputRefMobile,
    handlePickFile,
    handleFileChange,
    update,
    updateWithDebounce,
  }
}
