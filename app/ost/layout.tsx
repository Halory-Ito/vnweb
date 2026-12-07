import { OstLayoutGroup } from '@/features/ost/components/ost-layout-group'

import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'OST',
}

export default function OstLayout({ children }: { children: ReactNode }) {
  return <OstLayoutGroup>{children}</OstLayoutGroup>
}
