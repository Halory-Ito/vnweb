'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'

import {
  disarmLibraryScrollRestore,
  getPendingLibraryScrollTop,
  saveLibraryScrollPosition,
  setActiveLibraryScrollKey,
} from '../lib/library-scroll-restoration'

type UseLibraryScrollRestorationOptions = {
  scrollKey: string
  isReady: boolean
}

export function useLibraryScrollRestoration({
  scrollKey,
  isReady,
}: UseLibraryScrollRestorationOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const latestTopRef = useRef(0)
  const isRestoringRef = useRef(false)

  useEffect(() => {
    setActiveLibraryScrollKey(scrollKey)
  }, [scrollKey])

  useEffect(() => {
    if (!isReady) return
    const container = containerRef.current
    if (!container) return

    const handleScroll = () => {
      if (isRestoringRef.current) return
      latestTopRef.current = container.scrollTop
      saveLibraryScrollPosition(scrollKey, container.scrollTop)
    }

    container.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      container.removeEventListener('scroll', handleScroll)
      saveLibraryScrollPosition(scrollKey, latestTopRef.current, true)
    }
  }, [isReady, scrollKey])

  useLayoutEffect(() => {
    if (!isReady) return
    const container = containerRef.current
    if (!container) return

    const targetTop = getPendingLibraryScrollTop(scrollKey)
    if (targetTop === null) {
      latestTopRef.current = container.scrollTop
      return
    }

    isRestoringRef.current = true
    container.scrollTop = targetTop
    latestTopRef.current = targetTop

    let raf2 = 0
    const raf1 = window.requestAnimationFrame(() => {
      if (Math.abs(container.scrollTop - targetTop) > 2) {
        container.scrollTop = targetTop
      }
      raf2 = window.requestAnimationFrame(() => {
        if (Math.abs(container.scrollTop - targetTop) > 2) {
          container.scrollTop = targetTop
        }
        latestTopRef.current = container.scrollTop
        isRestoringRef.current = false
        disarmLibraryScrollRestore(scrollKey)
      })
    })

    return () => {
      window.cancelAnimationFrame(raf1)
      if (raf2) window.cancelAnimationFrame(raf2)
      isRestoringRef.current = false
    }
  }, [isReady, scrollKey])

  return containerRef
}
