export function CornerFiligree({
  color,
  position,
}: {
  color: string
  position: 'tl' | 'tr' | 'bl' | 'br'
}) {
  const transforms: Record<typeof position, string> = {
    tl: '',
    tr: 'scaleX(-1)',
    bl: 'scaleY(-1)',
    br: 'scale(-1, -1)',
  }

  const posStyle: Record<typeof position, React.CSSProperties> = {
    tl: { top: 10, left: 10 },
    tr: { top: 10, right: 10 },
    bl: { bottom: 10, left: 10 },
    br: { bottom: 10, right: 10 },
  }

  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      className="pointer-events-none absolute"
      style={{ ...posStyle[position], transform: transforms[position] }}
    >
      <path d="M1 27V7C1 3.686 3.686 1 7 1H27" stroke={color} strokeWidth="1.2" />
      <path d="M5 23V9C5 6.791 6.791 5 9 5H23" stroke={color} strokeWidth="0.7" opacity="0.65" />
      <path d="M9 1L11.5 3.5L9 6L6.5 3.5L9 1Z" fill={color} opacity="0.85" />
    </svg>
  )
}

export function DiamondDivider({ color }: { color: string }) {
  return (
    <div className="flex items-center justify-center gap-2">
      <div
        className="h-px flex-1"
        style={{ background: `linear-gradient(90deg, transparent, ${color})` }}
      />
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path d="M7 1L13 7L7 13L1 7L7 1Z" stroke={color} strokeWidth="1" />
        <path d="M7 4L10 7L7 10L4 7L7 4Z" fill={color} />
      </svg>
      <div
        className="h-px flex-1"
        style={{ background: `linear-gradient(270deg, transparent, ${color})` }}
      />
    </div>
  )
}

export function SparkleIcon({ color, size = 14 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z" fill={color} />
    </svg>
  )
}

export function BarcodeSvg({ color, seed }: { color: string; seed: number }) {
  const bars = [
    2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 2, 3, 1, 2, 1,
  ]
  let x = 0
  const rects = bars.map((w, i) => {
    const width = ((w + ((seed + i) % 2)) % 3) + 1
    const rect = { x, width, height: i % 5 === 0 ? 28 : 22 }
    x += width + (i % 3 === 0 ? 2 : 1.5)
    return rect
  })

  return (
    <svg width={x} height="28" viewBox={`0 0 ${x} 28`} fill="none">
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={0} width={r.width} height={r.height} fill={color} opacity="0.82" />
      ))}
    </svg>
  )
}

export function CoverImage({
  cover,
  title,
  fallbackColor,
  fallbackBg,
  className = 'h-full w-full object-cover',
}: {
  cover: string
  title: string
  fallbackColor: string
  fallbackBg: string
  className?: string
}) {
  if (cover) {
    return <img src={cover} alt={title} crossOrigin="anonymous" className={className} />
  }
  return (
    <div
      className="flex h-full w-full items-center justify-center p-2 text-center"
      style={{ backgroundColor: fallbackBg }}
    >
      <span className="line-clamp-2 text-xs font-semibold" style={{ color: fallbackColor }}>
        {title}
      </span>
    </div>
  )
}
