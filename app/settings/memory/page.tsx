import { MemoryMetadataSettings } from '@/features/settings'
import { MemoryPlaybackSettings } from '@/features/settings'

import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '回忆设置',
}

export default function MemorySettingsPage() {
  return (
    <div className="enter-panels space-y-6">
      <MemoryMetadataSettings />
      <MemoryPlaybackSettings />
    </div>
  )
}
