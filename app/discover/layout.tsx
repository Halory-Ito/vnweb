import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: '发现',
}

export default function DiscoverLayout({ children }: { children: ReactNode }) {
  return children
}
