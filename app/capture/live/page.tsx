import { Suspense } from 'react'

import { CaptureLiveView } from '@/features/capture'

import type { Viewport } from 'next'

export const viewport: Viewport = { viewportFit: 'cover' }

export default function CaptureLivePage() {
  return (
    <Suspense>
      <CaptureLiveView />
    </Suspense>
  )
}
