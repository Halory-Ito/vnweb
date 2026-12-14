'use client'

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

interface PosterContentFitProps {
  isFixedRatio: boolean
  className?: string
  children: ReactNode
}

/**
 * 固定比例画幅下的内容防溢出保护容器：
 * 当内容自然高度/宽度超出画布可用区域时，自动居中微缩以确保零裁切。
 */
export function PosterContentFit({ isFixedRatio, className, children }: PosterContentFitProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useLayoutEffect(() => {
    if (!isFixedRatio) {
      setScale(1)
      return
    }

    const box = boxRef.current
    const content = contentRef.current
    if (!box || !content) return

    const measure = () => {
      const boxW = box.clientWidth
      const boxH = box.clientHeight
      const contentW = content.scrollWidth
      const contentH = content.scrollHeight
      if (!boxW || !boxH || !contentW || !contentH) return

      const nextScale = Math.min(1, boxW / contentW, boxH / contentH)
      setScale((prev) => (Math.abs(prev - nextScale) > 0.005 ? nextScale : prev))
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    observer.observe(content)
    return () => observer.disconnect()
  }, [isFixedRatio, children])

  if (!isFixedRatio) {
    return <div className={className}>{children}</div>
  }

  return (
    <div ref={boxRef} className="relative flex min-h-0 flex-1 items-center justify-center">
      <div
        ref={contentRef}
        className={className}
        style={{
          width: '100%',
          minHeight: scale < 1 ? undefined : '100%',
          transform: scale < 1 ? `scale(${scale})` : undefined,
          transformOrigin: 'center center',
        }}
      >
        {children}
      </div>
    </div>
  )
}
