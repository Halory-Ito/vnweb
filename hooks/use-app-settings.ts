'use client'

import { useSyncExternalStore } from 'react'

import {
  getServerAppSettingsSnapshot,
  readAppSettings,
  subscribeAppSettings,
  subscribeSpoilerProtection,
  type AppSettings,
} from '@/lib/settings/app-settings'

const readSpoilerProtection = () => readAppSettings().spoilerProtection
const getServerSpoilerProtection = () => getServerAppSettingsSnapshot().spoilerProtection

export function useAppSettings(): AppSettings {
  return useSyncExternalStore(subscribeAppSettings, readAppSettings, getServerAppSettingsSnapshot)
}

export function useSpoilerProtection(): boolean {
  return useSyncExternalStore(
    subscribeSpoilerProtection,
    readSpoilerProtection,
    getServerSpoilerProtection,
  )
}
