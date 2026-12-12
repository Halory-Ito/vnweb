import { Suspense } from 'react'

import { LoadingRows } from '@/components/ui/loading'
import { PlatformSettings } from '@/features/settings'

import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '平台设置',
}

function SyncPageContent() {
  return <PlatformSettings />
}

export default function SyncPage() {
  return (
    <Suspense fallback={<LoadingRows count={6} className="py-4" rowClassName="h-14" />}>
      <SyncPageContent />
    </Suspense>
  )
}
