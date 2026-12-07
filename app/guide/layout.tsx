import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: '攻略',
}

export default function GuideLayout({ children }: { children: ReactNode }) {
  return children
}
