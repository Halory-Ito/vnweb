import { connection } from 'next/server'

import { GeneralSettings } from '@/features/settings'

import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '通用设置',
}

export default async function GeneralSettingsPage() {
  await connection()
  return <GeneralSettings showPortSettings={!process.env.RAILWAY_DEPLOYMENT_ID} />
}
