'use client'

import { useEffect, useRef, useState } from 'react'

function scrollParent(node: HTMLElement) {
  for (let parent = node.parentElement; parent; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent
  }
  return null
}

export function useLazyVisible(eager = false) {
  const ref = useRef<HTMLImageElement | null>(null)
  const [visible, setVisible] = useState(eager)

  useEffect(() => {
    if (eager) {
      setVisible(true)
      return
    }
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        setVisible(true)
        observer.disconnect()
      },
      { root: scrollParent(node), rootMargin: '160px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [eager])

  return { ref, visible }
}
