import { RecordTimeline } from '@/features/record'

import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '游玩时间线',
}

export default function RecordTimelinePage() {
  return <RecordTimeline />
}
