import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: '扫描',
}

export default function ScanLayout({ children }: { children: ReactNode }) {
  return children
}
