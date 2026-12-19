'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

import type { CSSProperties, ReactNode } from 'react'

export function Laurel({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 40"
      className={'h-[1.65em] shrink-0 fill-current ' + (flip ? '-scale-x-100' : '')}
    >
      <path d="M22 39Q-4 28 10 4" stroke="currentColor" fill="none" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          transform={'rotate(' + -i * 19 + ' 29 16)'}
          d="M7 11Q6 4 14 1Q13 7 7 11M7 13Q10 8 15 9Q12 14 7 13"
        />
      ))}
    </svg>
  )
}

export function Destination({
  href,
  className,
  children,
}: {
  href?: string
  className?: string
  children: ReactNode
}) {
  if (!href) return <span className={className}>{children}</span>
  return href.startsWith('/') ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  )
}

function AwardArtworkImage({
  src,
  fallback,
  className = '',
  loading,
}: {
  src: string
  fallback?: string
  className?: string
  loading?: 'eager' | 'lazy'
}) {
  const [activeSrc, setActiveSrc] = useState(src)
  const [loaded, setLoaded] = useState(false)
  const [hidden, setHidden] = useState(false)

  if (hidden) return null

  return (
    <>
      {!loaded && <span aria-hidden="true" className="award-artwork-shimmer" />}
      <Image
        unoptimized
        fill
        alt=""
        loading={loading}
        src={activeSrc}
        onLoad={() => setLoaded(true)}
        className={[
          'award-artwork-img object-cover object-[center_30%]',
          loaded ? 'is-loaded' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        onError={() => {
          if (fallback && fallback !== activeSrc) {
            setActiveSrc(fallback)
            return
          }
          setHidden(true)
        }}
      />
    </>
  )
}

export function AwardArtwork({
  src,
  fallback,
  className = '',
  loading,
}: {
  src: string
  fallback?: string
  className?: string
  loading?: 'eager' | 'lazy'
}) {
  if (!src) return null
  return (
    <AwardArtworkImage
      key={src}
      src={src}
      fallback={fallback}
      className={className}
      loading={loading}
    />
  )
}

const SPARKLES: Array<{
  left: string
  top: string
  size: string
  duration: string
  delay: string
  drift: string
  opacity: number
}> = [
  {
    left: '12%',
    top: '76%',
    size: '9px',
    duration: '6.8s',
    delay: '0s',
    drift: '14px',
    opacity: 0.72,
  },
  {
    left: '24%',
    top: '64%',
    size: '6px',
    duration: '5.6s',
    delay: '1.1s',
    drift: '-10px',
    opacity: 0.56,
  },
  {
    left: '36%',
    top: '82%',
    size: '8px',
    duration: '7.4s',
    delay: '2.2s',
    drift: '18px',
    opacity: 0.65,
  },
  {
    left: '48%',
    top: '28%',
    size: '7px',
    duration: '6.2s',
    delay: '0.6s',
    drift: '-12px',
    opacity: 0.55,
  },
  {
    left: '61%',
    top: '70%',
    size: '10px',
    duration: '7.1s',
    delay: '1.7s',
    drift: '16px',
    opacity: 0.75,
  },
  {
    left: '72%',
    top: '34%',
    size: '6px',
    duration: '5.9s',
    delay: '2.8s',
    drift: '-14px',
    opacity: 0.52,
  },
  {
    left: '84%',
    top: '74%',
    size: '8px',
    duration: '6.5s',
    delay: '0.9s',
    drift: '10px',
    opacity: 0.68,
  },
  {
    left: '91%',
    top: '42%',
    size: '5px',
    duration: '5.4s',
    delay: '2.1s',
    drift: '-8px',
    opacity: 0.48,
  },
]

export function AwardSparkles() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
      {SPARKLES.map((item, idx) => (
        <span
          key={idx}
          className="award-sparkle"
          style={
            {
              left: item.left,
              top: item.top,
              width: item.size,
              height: item.size,
              '--sparkle-duration': item.duration,
              '--sparkle-delay': item.delay,
              '--sparkle-drift': item.drift,
              '--sparkle-opacity': item.opacity,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

export function AwardCornerOrnaments() {
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <svg
          key={i}
          aria-hidden="true"
          viewBox="0 0 160 72"
          className="award-ornament"
          style={{
            top: i < 2 ? 12 : undefined,
            bottom: i >= 2 ? 12 : undefined,
            left: i % 2 ? undefined : 12,
            right: i % 2 ? 12 : undefined,
            transform: 'scale(' + (i % 2 ? -1 : 1) + ',' + (i >= 2 ? -1 : 1) + ')',
          }}
        >
          <path d="M1 72V1H160M1 30Q4 4 34 1M5 29C15 0 45 19 37 5C33 0 23 8 41 10Q48 11 54 6M6 22Q5 6 22 6M9 15L13 11 17 15 13 19Z" />
        </svg>
      ))}
    </>
  )
}
