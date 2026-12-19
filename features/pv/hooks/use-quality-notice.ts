import { useEffect, useMemo } from 'react'
import { toast } from 'sonner'

import { usePlayerScreen } from './use-pv-fullscreen'

export function useQualityNotice() {
  const { showNotice } = usePlayerScreen()
  const notice = useMemo(() => {
    function show(message: string, duration?: number) {
      showNotice(message)
      if (duration) timer = setTimeout(() => showNotice(''), duration)
    }
    let id: string | number | undefined
    let target: number | undefined
    let started = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    function reset() {
      clearTimeout(timer)
      showNotice('')
      if (id !== undefined) toast.dismiss(id)
      id = undefined
      target = undefined
    }
    function fail() {
      if (target === undefined) return
      clearTimeout(timer)
      toast.error('清晰度切换失败', { id, duration: 2500 })
      show('清晰度切换失败', 2500)
      id = undefined
      target = undefined
    }
    function confirm(height: number) {
      if (target === undefined || height !== target) return
      clearTimeout(timer)
      target = undefined
      timer = setTimeout(
        () => {
          const message = '清晰度切换成功 · ' + (height ? height + 'p' : '自动')
          show(message, 1800)
          toast.success(message, {
            id,
            duration: 1800,
          })
          id = undefined
        },
        Math.max(0, 450 - (Date.now() - started)),
      )
    }
    return {
      confirm,
      fail,
      reset,
      start(height: number) {
        reset()
        target = height
        started = Date.now()
        const message = '正在切换清晰度 · ' + (height ? height + 'p' : '自动')
        show(message)
        id = toast.loading(message)
        timer = setTimeout(fail, 200000)
      },
    }
  }, [showNotice])
  useEffect(() => notice.reset, [notice])
  return notice
}
