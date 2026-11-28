import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: '角色管理',
}

export default function CharacterLayout({ children }: { children: ReactNode }) {
  return children
}
