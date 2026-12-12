'use client'

import { atom, useAtomValue, useStore, type WritableAtom } from 'jotai'
import { useEffect, useLayoutEffect } from 'react'

import {
  borderlessAtom,
  hasStoredNativeTitleBar,
  headerHiddenAtom,
  nativeTitleBarAtom,
  sidebarHiddenAtom,
} from './use-layout-visibility'
import { syncDesktopAppBranding, syncDesktopNativeTitleBar } from '@/lib/desktop-window'
import { applyAppBrandingToDocument, startAppTitleObserver } from '@/lib/settings/app-branding'
import {
  getAppSettingsApi,
  normalizeAppSettings,
  notifyAppSettingsChanged,
  readAppSettings,
  subscribeAppSettings,
  writeAppSettings,
} from '@/lib/settings/app-settings'
import {
  getBackgroundConfigApi,
  mergeBackgroundConfigData,
  notifyBackgroundSettingsChanged,
  readBackgroundSettings,
  writeBackgroundSettings,
} from '@/lib/settings/background-settings'
import {
  getEmptyStateConfigApi,
  parseEmptyStateSettings,
  readEmptyStateSnapshot,
  updateEmptyStateConfigApi,
  writeEmptyStateSettings,
} from '@/lib/settings/empty-state-settings'
import {
  applyFontSettingsToDocument,
  FONT_SETTINGS_EVENT,
  FONT_SETTINGS_STORAGE_KEY,
  getFontConfigApi,
  notifyFontSettingsChanged,
  readFontSettings,
  updateFontConfigApi,
  writeFontSettings,
} from '@/lib/settings/font-settings'
import {
  gameCardRadiusAtom,
  gameCardTitleHiddenAtom,
  gameCoverStyleAtom,
} from '@/lib/settings/game-card-appearance'
import {
  folderColorsAtom,
  folderPaletteAtom,
  folderPaletteModeAtom,
} from '@/lib/settings/game-library-folder-colors'
import { gameLibraryGridDisplayAtom } from '@/lib/settings/game-library-grid-display'
import { gameLibraryGroupAtom } from '@/lib/settings/game-library-group'
import { gameLibraryLayoutAtom } from '@/lib/settings/game-library-layout'
import {
  applyGlassSettingsToDocument,
  getGlassConfigApi,
  GLASS_SETTINGS_EVENT,
  GLASS_SETTINGS_STORAGE_KEY,
  normalizeGlassSettings,
  notifyGlassSettingsChanged,
  readGlassSettings,
  writeGlassSettings,
} from '@/lib/settings/glass-settings'
import {
  getLayoutConfigApi,
  hasUserModifiedLayoutKey,
  type LayoutSettings,
  runWithoutLayoutSync,
  updateLayoutConfigApi,
} from '@/lib/settings/layout-settings'
import {
  getStartupConfigApi,
  normalizeStartupSettings,
  notifyStartupSettingsChanged,
  writeStartupSettings,
} from '@/lib/settings/startup-settings'
import {
  applySurfaceSettingsToDocument,
  getSurfaceConfigApi,
  normalizeSurfaceSettings,
  notifySurfaceSettingsChanged,
  readSurfaceSettings,
  SURFACE_SETTINGS_EVENT,
  SURFACE_SETTINGS_STORAGE_KEY,
  writeSurfaceSettings,
} from '@/lib/settings/surface-settings'

const bootstrappedStores = new WeakSet<ReturnType<typeof useStore>>()
const layoutBootstrapReadyAtom = atom(false)

function syncLayoutAtomIfUnmodified<K extends keyof LayoutSettings>(
  store: ReturnType<typeof useStore>,
  key: K,
  targetAtom: WritableAtom<LayoutSettings[K], [LayoutSettings[K]], void>,
  value: LayoutSettings[K],
) {
  if (!hasUserModifiedLayoutKey(key)) {
    store.set(targetAtom, value)
  }
}

export function useAppAppearance() {
  const store = useStore()
  const nativeTitleBar = useAtomValue(nativeTitleBarAtom)
  const layoutBootstrapReady = useAtomValue(layoutBootstrapReadyAtom)

  // Subscribe before reading so atomWithStorage restores local preferences before paint.
  useLayoutEffect(() => {
    const style = document.documentElement.style
    const syncTitle = () =>
      style.setProperty(
        '--game-card-title-display',
        store.get(gameCardTitleHiddenAtom) ? 'none' : 'block',
      )
    const syncRadius = () =>
      style.setProperty('--game-card-radius', store.get(gameCardRadiusAtom) + 'px')
    const stopTitle = store.sub(gameCardTitleHiddenAtom, syncTitle)
    const stopRadius = store.sub(gameCardRadiusAtom, syncRadius)
    syncTitle()
    syncRadius()
    return () => {
      stopTitle()
      stopRadius()
    }
  }, [store])

  useLayoutEffect(() => {
    const syncBorderless = () => {
      document.documentElement.toggleAttribute('data-borderless', store.get(borderlessAtom))
    }

    const unsubscribe = store.sub(borderlessAtom, syncBorderless)
    syncBorderless()
    return unsubscribe
  }, [store])

  useEffect(() => {
    const current = store.get(nativeTitleBarAtom)
    if (current !== nativeTitleBar) {
      return
    }
    if (
      !layoutBootstrapReady &&
      !hasStoredNativeTitleBar() &&
      !hasUserModifiedLayoutKey('nativeTitleBar')
    ) {
      return
    }
    void syncDesktopNativeTitleBar(current)
  }, [layoutBootstrapReady, nativeTitleBar, store])

  useEffect(() => {
    const syncGlassSettings = () => {
      applyGlassSettingsToDocument(readGlassSettings())
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === GLASS_SETTINGS_STORAGE_KEY) {
        syncGlassSettings()
      }
    }

    syncGlassSettings()
    window.addEventListener(GLASS_SETTINGS_EVENT, syncGlassSettings)
    window.addEventListener('storage', handleStorage)

    return () => {
      window.removeEventListener(GLASS_SETTINGS_EVENT, syncGlassSettings)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  useEffect(() => {
    const syncSurfaceSettings = () => {
      applySurfaceSettingsToDocument(readSurfaceSettings())
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === SURFACE_SETTINGS_STORAGE_KEY) {
        syncSurfaceSettings()
      }
    }

    syncSurfaceSettings()
    window.addEventListener(SURFACE_SETTINGS_EVENT, syncSurfaceSettings)
    window.addEventListener('storage', handleStorage)

    return () => {
      window.removeEventListener(SURFACE_SETTINGS_EVENT, syncSurfaceSettings)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  useEffect(() => {
    // Jotai subscriptions and the panel layout effect now own these settings.
    const root = document.documentElement
    root.removeAttribute('data-initial-header-hidden')
    root.removeAttribute('data-initial-sidebar-hidden')
    root.removeAttribute('data-initial-library')
    root.removeAttribute('data-initial-view')
    root.style.removeProperty('--initial-category-width')
  }, [])

  useEffect(() => {
    const syncFontSettings = () => {
      void applyFontSettingsToDocument(readFontSettings())
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === FONT_SETTINGS_STORAGE_KEY) {
        syncFontSettings()
      }
    }

    syncFontSettings()
    window.addEventListener(FONT_SETTINGS_EVENT, syncFontSettings)
    window.addEventListener('storage', handleStorage)

    return () => {
      window.removeEventListener(FONT_SETTINGS_EVENT, syncFontSettings)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  useEffect(() => {
    const syncBranding = () => {
      applyAppBrandingToDocument(readAppSettings())
    }

    const stopObserver = startAppTitleObserver()
    syncBranding()
    const unsubscribe = subscribeAppSettings(syncBranding)

    return () => {
      unsubscribe()
      stopObserver()
    }
  }, [])

  useEffect(() => {
    if (bootstrappedStores.has(store)) {
      return
    }
    bootstrappedStores.add(store)

    void getLayoutConfigApi()
      .then((res) => {
        if (res.persisted) {
          runWithoutLayoutSync(() => {
            syncLayoutAtomIfUnmodified(
              store,
              'sidebarHidden',
              sidebarHiddenAtom,
              res.data.sidebarHidden,
            )
            syncLayoutAtomIfUnmodified(
              store,
              'headerHidden',
              headerHiddenAtom,
              res.data.headerHidden,
            )
            syncLayoutAtomIfUnmodified(store, 'borderless', borderlessAtom, res.data.borderless)
            syncLayoutAtomIfUnmodified(
              store,
              'nativeTitleBar',
              nativeTitleBarAtom,
              res.data.nativeTitleBar,
            )
            syncLayoutAtomIfUnmodified(
              store,
              'gameLibraryLayout',
              gameLibraryLayoutAtom,
              res.data.gameLibraryLayout,
            )
            syncLayoutAtomIfUnmodified(
              store,
              'gameLibraryGridDisplay',
              gameLibraryGridDisplayAtom,
              res.data.gameLibraryGridDisplay,
            )
            syncLayoutAtomIfUnmodified(
              store,
              'gameLibraryGroup',
              gameLibraryGroupAtom,
              res.data.gameLibraryGroup,
            )
            syncLayoutAtomIfUnmodified(
              store,
              'gameCardTitleHidden',
              gameCardTitleHiddenAtom,
              res.data.gameCardTitleHidden,
            )
            syncLayoutAtomIfUnmodified(
              store,
              'gameCardRadius',
              gameCardRadiusAtom,
              res.data.gameCardRadius,
            )
            syncLayoutAtomIfUnmodified(
              store,
              'gameCoverStyle',
              gameCoverStyleAtom,
              res.data.gameCoverStyle,
            )
            syncLayoutAtomIfUnmodified(
              store,
              'folderPalette',
              folderPaletteAtom,
              res.data.folderPalette,
            )
            syncLayoutAtomIfUnmodified(
              store,
              'folderPaletteMode',
              folderPaletteModeAtom,
              res.data.folderPaletteMode,
            )
            syncLayoutAtomIfUnmodified(
              store,
              'folderColors',
              folderColorsAtom,
              res.data.folderColors,
            )
          })
          return
        }

        void updateLayoutConfigApi({
          sidebarHidden: store.get(sidebarHiddenAtom),
          headerHidden: store.get(headerHiddenAtom),
          borderless: store.get(borderlessAtom),
          nativeTitleBar: store.get(nativeTitleBarAtom),
          gameLibraryLayout: store.get(gameLibraryLayoutAtom),
          gameLibraryGridDisplay: store.get(gameLibraryGridDisplayAtom),
          gameLibraryGroup: store.get(gameLibraryGroupAtom),
          gameCardTitleHidden: store.get(gameCardTitleHiddenAtom),
          gameCardRadius: store.get(gameCardRadiusAtom),
          gameCoverStyle: store.get(gameCoverStyleAtom),
          folderPalette: store.get(folderPaletteAtom),
          folderPaletteMode: store.get(folderPaletteModeAtom),
          folderColors: store.get(folderColorsAtom),
        })
      })
      .catch((error) => {
        console.error('Bootstrap layout settings failed:', error)
      })
      .finally(() => {
        store.set(layoutBootstrapReadyAtom, true)
      })

    void getGlassConfigApi()
      .then((res) => {
        if (!res?.data) return
        const normalized = normalizeGlassSettings(res.data)
        if (JSON.stringify(readGlassSettings()) === JSON.stringify(normalized)) return
        writeGlassSettings(normalized)
        notifyGlassSettingsChanged()
      })
      .catch((error) => {
        console.error('Bootstrap glass settings failed:', error)
      })

    void getBackgroundConfigApi()
      .then((res) => {
        if (!res?.data) return
        const localSettings = readBackgroundSettings()
        const merged = mergeBackgroundConfigData(localSettings, res.data)
        if (JSON.stringify(localSettings) === JSON.stringify(merged)) return
        writeBackgroundSettings(merged)
        notifyBackgroundSettingsChanged()
      })
      .catch((error) => {
        console.error('Bootstrap background settings failed:', error)
      })

    void getStartupConfigApi()
      .then((res) => {
        if (!res?.data) return
        writeStartupSettings(normalizeStartupSettings(res.data))
        notifyStartupSettingsChanged()
      })
      .catch((error) => {
        console.error('Bootstrap startup settings failed:', error)
      })

    void getEmptyStateConfigApi()
      .then((res) => {
        if (res.persisted) {
          writeEmptyStateSettings(res.data)
          return
        }
        void updateEmptyStateConfigApi(parseEmptyStateSettings(readEmptyStateSnapshot()))
      })
      .catch((error) => {
        console.error('Bootstrap empty state settings failed:', error)
      })

    void getFontConfigApi()
      .then((res) => {
        if (res.persisted) {
          if (JSON.stringify(readFontSettings()) === JSON.stringify(res.data)) return
          writeFontSettings(res.data)
          notifyFontSettingsChanged()
          return
        }
        void updateFontConfigApi(readFontSettings())
      })
      .catch((error) => {
        console.error('Bootstrap font settings failed:', error)
      })

    void getAppSettingsApi()
      .then((res) => {
        if (!res?.data) return
        const normalized = normalizeAppSettings(res.data)
        if (JSON.stringify(readAppSettings()) !== JSON.stringify(normalized)) {
          writeAppSettings(normalized)
          notifyAppSettingsChanged()
        }
        void syncDesktopAppBranding(document.title)
      })
      .catch((error) => {
        console.error('Bootstrap app settings failed:', error)
      })

    void getSurfaceConfigApi()
      .then((res) => {
        if (!res?.data) return
        const normalized = normalizeSurfaceSettings(res.data)
        if (JSON.stringify(readSurfaceSettings()) === JSON.stringify(normalized)) return
        writeSurfaceSettings(normalized)
        notifySurfaceSettingsChanged()
      })
      .catch((error) => {
        console.error('Bootstrap surface settings failed:', error)
      })
  }, [store])
}
