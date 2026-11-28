const runtimeState = globalThis as typeof globalThis & {
  __VNWEB_RUNNING_SCANS__?: Map<number, AbortController>
}

function getRunningScansMap(): Map<number, AbortController> {
  if (!runtimeState.__VNWEB_RUNNING_SCANS__) {
    runtimeState.__VNWEB_RUNNING_SCANS__ = new Map<number, AbortController>()
  }
  return runtimeState.__VNWEB_RUNNING_SCANS__
}

/** 判断指定扫描器当前是否正在运行。 */
export function isScanRunning(scannerId: number): boolean {
  return getRunningScansMap().has(scannerId)
}

/** 返回当前所有运行中的扫描器 ID 列表。 */
export function getRunningScannerIds(): number[] {
  return Array.from(getRunningScansMap().keys())
}

/** 为扫描器注册运行控制器；若已在运行中则返回 null。 */
export function registerRunningScan(scannerId: number): AbortController | null {
  const map = getRunningScansMap()
  if (map.has(scannerId)) {
    return null
  }
  const controller = new AbortController()
  map.set(scannerId, controller)
  return controller
}

/** 触发并移除运行中的扫描任务；若存在运行中任务则返回 true。 */
export function abortRunningScan(scannerId: number): boolean {
  const map = getRunningScansMap()
  const controller = map.get(scannerId)
  if (!controller) {
    return false
  }
  controller.abort()
  map.delete(scannerId)
  return true
}

/** 任务结束清理，仅当控制器仍为本次注册实例时删除。 */
export function finishRunningScan(scannerId: number, controller: AbortController): void {
  const map = getRunningScansMap()
  if (map.get(scannerId) === controller) {
    map.delete(scannerId)
  }
}
