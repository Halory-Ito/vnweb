import { useCallback } from 'react'

import type { PlatformVisibilityKey } from '@/lib/settings/platform-visibility'

export function usePlatformJump() {
  return useCallback((platform: PlatformVisibilityKey) => {
    const key = platform === 'enhanced' ? 'netease' : platform
    const anchor = document.getElementById(`platform-section-${key}`)
    const target = anchor?.closest('form, section')
    if (!(target instanceof HTMLElement)) return
    const container = target.closest<HTMLElement>('[data-settings-scroll]')
    if (!container) return
    // 仅滚动设置内容，避免 scrollIntoView 同时滚动外层应用布局。
    const margin = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0
    const top =
      container.scrollTop +
      target.getBoundingClientRect().top -
      container.getBoundingClientRect().top -
      margin
    target.tabIndex = -1
    target.focus({ preventScroll: true })
    container.scrollTo({
      top: Math.max(0, Math.min(top, container.scrollHeight - container.clientHeight)),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }, [])
}
