import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import { selectExeFile } from '@/api'
import { isDesktopRuntime, pickDesktopGamePath } from '@/lib/desktop-window'
import { LAUNCH_TOOL_REGISTRY } from '@/lib/settings/launch-tools'

import type { LaunchTool } from '@/types'

async function readLogo(file: File) {
  if (
    file.size > 5 * 1024 * 1024 ||
    !/^image\/(png|jpeg|webp|x-icon|vnd.microsoft.icon)$/.test(file.type)
  )
    throw new Error()
  const image = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error()
    const ratio = 128 / Math.max(image.width, image.height)
    const w = image.width * ratio,
      h = image.height * ratio
    ctx.drawImage(image, (128 - w) / 2, (128 - h) / 2, w, h)
    return canvas.toDataURL('image/png')
  } finally {
    image.close()
  }
}
export function useLaunchToolEditor(initial: LaunchTool | 'new') {
  const tool = initial === 'new' ? undefined : initial
  const builtin = LAUNCH_TOOL_REGISTRY.find((t) => t.id === tool?.id)
  const [name, setName] = useState(tool?.name ?? '')
  const [logo, setLogo] = useState(tool?.logo ?? '')
  const [exePath, setPath] = useState(tool?.exePath ?? '')
  const upload = useMutation({
    mutationFn: readLogo,
    onSuccess: setLogo,
    onError: () => toast.error('请选择 5 MB 以内的 PNG、JPEG、WebP 或 ICO 图片'),
  })
  const pick = useMutation({
    mutationFn: () =>
      isDesktopRuntime() ? pickDesktopGamePath('executable') : selectExeFile('选择可执行文件'),
    onSuccess: (path) => {
      if (!path) return
      setPath(path)
      if (!name.trim())
        setName((path.split(/[\\/]/).pop() ?? '').replace(/\.exe$/i, '').slice(0, 48))
    },
    onError: () => toast.error('选择可执行文件失败'),
  })
  return {
    builtin,
    tool,
    name,
    setName,
    logo,
    setLogo,
    exePath,
    setPath,
    upload,
    pick,
    draft: { id: tool?.id, name: name.trim(), logo, exePath: exePath.trim() },
    valid: !!name.trim() && (!!builtin || !!exePath.trim()),
  }
}
