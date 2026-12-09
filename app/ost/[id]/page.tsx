'use client'

import { use } from 'react'

import { OstDetailView } from '@/features/ost'

export default function SongPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  return <OstDetailView ostId={Number(resolvedParams.id)} />
}
