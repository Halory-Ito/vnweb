'use client'

import { useSetAtom } from 'jotai'
import { useEffect } from 'react'

import { bgAtom } from '@/atom/global'
import {
  getCurrentDeviceBackgroundImage,
  readBackgroundSettings,
} from '@/lib/settings/background-settings'

const getDefaultSettingsBg = () => {
  const settings = readBackgroundSettings()
  const deviceCustom = getCurrentDeviceBackgroundImage(settings)
  if (settings.customBackgroundEnabled && deviceCustom) {
    return deviceCustom
  }
  return settings.lastGameBackgroundImage
}

export function useCharacterGameBackground(gameBg: string | undefined, hasLoaded: boolean) {
  const setBg = useSetAtom(bgAtom)

  useEffect(() => {
    if (!hasLoaded) {
      return
    }
    const nextBg = gameBg?.trim()
    if (nextBg) {
      setBg(nextBg)
      return
    }
    setBg(getDefaultSettingsBg())
  }, [gameBg, hasLoaded, setBg])

  useEffect(() => {
    return () => {
      setBg(getDefaultSettingsBg())
    }
  }, [setBg])
}
