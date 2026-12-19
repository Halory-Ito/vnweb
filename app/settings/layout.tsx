import { SettingsNavigation } from '@/features/settings'

import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: '设置',
}

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-settings-scroll
      className="max-h-[100cqh] w-full min-w-0 space-y-2 overflow-y-auto p-4 pt-3 sm:pt-4"
    >
      <SettingsNavigation />
      {children}
    </div>
  )
}
