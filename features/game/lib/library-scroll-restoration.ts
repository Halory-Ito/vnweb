const STORAGE_KEY = 'vnweb:game-library-scroll-positions'
const MAX_STORED_KEYS = 40

const scrollPositions = new Map<string, number>()

let activeScrollKey: string | null = null
let restoreArmedForKey: string | null = null
let storageHydrated = false

function hydrateFromSessionStorage() {
  if (storageHydrated || typeof window === 'undefined') return
  storageHydrated = true
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw) as Record<string, unknown>
    if (!parsed || typeof parsed !== 'object') return
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
        scrollPositions.set(key, value)
      }
    }
  } catch {
    // 忽略 sessionStorage 读取异常
  }
}

function persistToSessionStorage() {
  if (typeof window === 'undefined') return
  try {
    const entries = Array.from(scrollPositions.entries()).slice(-MAX_STORED_KEYS)
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)))
  } catch {
    // 忽略 sessionStorage 写入异常
  }
}

export function setActiveLibraryScrollKey(key: string) {
  hydrateFromSessionStorage()
  activeScrollKey = key
}

export function saveLibraryScrollPosition(key: string, scrollTop: number, persist = false) {
  hydrateFromSessionStorage()
  const safeTop = Math.max(0, Math.round(scrollTop))
  scrollPositions.set(key, safeTop)
  if (scrollPositions.size > MAX_STORED_KEYS) {
    const oldestKey = scrollPositions.keys().next().value
    if (oldestKey) scrollPositions.delete(oldestKey)
  }
  if (persist) {
    persistToSessionStorage()
  }
}

export function armLibraryScrollRestore() {
  hydrateFromSessionStorage()
  if (activeScrollKey) {
    restoreArmedForKey = activeScrollKey
    persistToSessionStorage()
  }
}

export function getPendingLibraryScrollTop(key: string): number | null {
  hydrateFromSessionStorage()
  if (restoreArmedForKey !== key) {
    return null
  }
  const saved = scrollPositions.get(key)
  return typeof saved === 'number' && saved > 0 ? saved : null
}

export function disarmLibraryScrollRestore(key: string) {
  if (restoreArmedForKey === key) {
    restoreArmedForKey = null
  }
}
