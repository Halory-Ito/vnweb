import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

export const FullscreenContext = createContext<{
  container: HTMLDivElement | null
  toggle: () => void
  supported: boolean
  showNotice: (message: string) => void
}>({ toggle: () => {}, container: null, supported: false, showNotice: () => {} })

export const usePlayerScreen = () => useContext(FullscreenContext)

export function usePvFullscreen() {
  const root = useRef<HTMLDivElement>(null)
  const [supported, setSupported] = useState(false)
  const [container, setContainer] = useState<HTMLDivElement | null>(null)
  const [message, showNotice] = useState('')
  useEffect(() => {
    const sync = () =>
      setContainer(document.fullscreenElement === root.current ? root.current : null)
    setSupported(Boolean(document.fullscreenEnabled && root.current?.requestFullscreen))
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  async function toggle() {
    if (!root.current || !supported) return
    try {
      if (document.fullscreenElement === root.current) await document.exitFullscreen()
      else await root.current.requestFullscreen()
    } catch {
      toast.error('无法切换全屏模式')
    }
  }
  return { root, toggle, message, screen: { toggle, container, supported, showNotice } }
}
