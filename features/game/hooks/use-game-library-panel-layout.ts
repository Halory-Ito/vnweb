import { useCallback, useLayoutEffect, useRef } from 'react'
import { useGroupRef } from 'react-resizable-panels'

import type { Layout } from 'react-resizable-panels'

type PanelLayoutConfig = {
  sidebarId: string
  contentId: string
  storageKey: string
}

export const LIST_PANEL_LAYOUT: PanelLayoutConfig = {
  sidebarId: 'game-sidebar',
  contentId: 'game-content',
  storageKey: 'vnweb.layout.game-list-sidebar-width',
}

export const HYBRID_PANEL_LAYOUT: PanelLayoutConfig = {
  sidebarId: 'library-categories',
  contentId: 'library-content',
  storageKey: 'vnweb.layout.library-category-width',
}

function isValidWidth(width: number | undefined): width is number {
  return typeof width === 'number' && width >= 0 && width <= 100
}

function readWidth(config: PanelLayoutConfig) {
  try {
    const stored = window.localStorage.getItem(config.storageKey)
    if (!stored?.trim()) return null

    const width = Number(stored)
    return isValidWidth(width) ? width : null
  } catch {
    return null
  }
}

export function useGameLibraryPanelLayout(enabled: boolean, config: PanelLayoutConfig) {
  const groupRef = useGroupRef()
  const pendingWidthRef = useRef<number | null>(null)
  const canSaveRef = useRef(false)

  const restoreWidth = useCallback(
    (layout: Layout) => {
      const width = pendingWidthRef.current
      const group = groupRef.current
      if (!group || width === null) return
      if (layout[config.sidebarId] === undefined || layout[config.contentId] === undefined) return

      pendingWidthRef.current = null
      if (layout[config.sidebarId] !== width) {
        group.setLayout({
          [config.sidebarId]: width,
          [config.contentId]: 100 - width,
        })
      }
    },
    [config, groupRef],
  )

  useLayoutEffect(() => {
    if (!enabled) return

    pendingWidthRef.current = readWidth(config)
    const group = groupRef.current
    if (group && pendingWidthRef.current !== null) restoreWidth(group.getLayout())

    // Ignore the group's initial layout until storage has been read.
    canSaveRef.current = true
    return () => {
      canSaveRef.current = false
      pendingWidthRef.current = null
    }
  }, [config, enabled, groupRef, restoreWidth])

  function onLayoutChanged(layout: Layout) {
    if (!enabled || !canSaveRef.current || layout[config.contentId] === undefined) return
    if (pendingWidthRef.current !== null) {
      restoreWidth(layout)
      return
    }

    const width = layout[config.sidebarId]
    if (!isValidWidth(width)) return

    try {
      window.localStorage.setItem(config.storageKey, String(width))
    } catch {
      // Resizing still works when local storage is unavailable.
    }
  }

  return { groupRef, onLayoutChanged }
}
