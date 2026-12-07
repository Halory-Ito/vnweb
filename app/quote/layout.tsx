import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: '摘录',
}

export default function QuoteLayout({ children }: { children: ReactNode }) {
  return children
}
