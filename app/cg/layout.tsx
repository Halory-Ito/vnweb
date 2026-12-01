import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'CG 管理',
}

export default function CgLayout({ children }: { children: ReactNode }) {
  return children
}
