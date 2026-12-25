'use client'

import { useLazyVisible } from '@/hooks/use-lazy-visible'

type LazyImageProps = {
  src: string
  alt: string
  eager?: boolean
  className?: string
  onError?: () => void
}

export function LazyImage({ src, alt, eager = false, className, onError }: LazyImageProps) {
  const { ref, visible } = useLazyVisible(eager)

  return (
    <img
      ref={ref}
      src={visible ? src : undefined}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
      onError={onError}
    />
  )
}
