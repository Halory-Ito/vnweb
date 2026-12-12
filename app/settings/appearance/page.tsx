import {
  BackgroundSection,
  ChartSection,
  EmptyStateSection,
  FontSection,
  GameCardSection,
  GlassSection,
  GuideSection,
  LayoutSection,
  StartupSection,
  StatusSection,
  SurfaceSection,
} from '@/features/appearance'

import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '外观设置',
}

export default function AppearancePage() {
  return (
    <>
      <div className="enter-panels space-y-6">
        <LayoutSection />
        <GameCardSection />
        <EmptyStateSection />
        <FontSection />
        <StatusSection />
        <BackgroundSection />
        <StartupSection />
        <GlassSection />
        <SurfaceSection />
        <ChartSection />
        <GuideSection />
      </div>
    </>
  )
}
