import {
  BackupContentSection,
  BackupSettingsProvider,
  GameSaveSection,
  LocalBackupSection,
  PlatformImportSection,
  SyncServerPanel,
} from '@/features/backup'

import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '备份设置',
}

export default function BackupPage() {
  return (
    <BackupSettingsProvider>
      <div className="enter-panels space-y-6">
        <SyncServerPanel />
        <BackupContentSection />
        <GameSaveSection />
        <LocalBackupSection />
        <PlatformImportSection />
      </div>
    </BackupSettingsProvider>
  )
}
