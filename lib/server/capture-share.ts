import { randomUUID } from 'node:crypto'

import { keepGameRendering } from './background-game-window'
import { createCaptureMouse } from './capture-mouse'
import { createLoopback } from './windows-loopback'
import { parseCombo, type Binding } from '@/features/capture/lib/capture-hotkeys'

type CaptureShareState = {
  token: string
  monitor?: number[]
  bindings: Binding[]
  manual: boolean
  windowExpiry?: ReturnType<typeof setTimeout>
  restoreWindow?: () => void
  reference?: string
  owner: string
  mouse?: ReturnType<typeof createCaptureMouse>
  control?: { target?: string; starting: boolean; retryAt: number }
  expiry?: ReturnType<typeof setTimeout>
  audio?: ReturnType<typeof createLoopback>
  audioEnabled?: boolean
  audioExpiry?: ReturnType<typeof setTimeout>
  top: number
  frame: Uint8Array | null
  updatedAt: number
}

const globalForCaptureShare = globalThis as typeof globalThis & {
  __vnwebCaptureShare?: CaptureShareState | null
}

function getState() {
  return globalForCaptureShare.__vnwebCaptureShare ?? null
}

export function getCaptureShareStatus() {
  const state = getState()
  return {
    sharing: Boolean(state),
    mouseReady: Boolean(state?.mouse?.available()),
    updatedAt: state?.updatedAt ?? 0,
    hasFrame: Boolean(state?.frame),
  }
}

function stopBackground(state: CaptureShareState) {
  clearTimeout(state.windowExpiry)
  state.windowExpiry = undefined
  state.restoreWindow?.()
  state.restoreWindow = undefined
}

function trackBackground(state: CaptureShareState) {
  if (!state.manual || !state.reference) return
  if (state.windowExpiry) {
    state.windowExpiry.refresh()
    return
  }
  const [handle, pid] = state.reference.split(':')
  state.restoreWindow = keepGameRendering(Number(pid), handle)
  // Recover the window even when the sharing tab exits without sending stop.
  state.windowExpiry = setTimeout(() => stopBackground(state), 15000)
}

export function startCaptureShare(
  reference?: string,
  manual = false,
  monitor?: number[],
  bindings: Binding[] = [],
) {
  stopCaptureShare()
  const owner = randomUUID()
  const token = randomUUID()
  globalForCaptureShare.__vnwebCaptureShare = {
    token,
    owner,
    reference,
    manual,
    monitor,
    bindings,
    frame: null,
    top: 0,
    updatedAt: Date.now(),
  }
  trackBackground(globalForCaptureShare.__vnwebCaptureShare)
  return { token, owner }
}

export function stopCaptureShare(token?: string) {
  const state = getState()
  if (!state) return
  if (token && token !== state.owner) return
  stopBackground(state)
  stopAudio(state)
  disableMouse(state)
  globalForCaptureShare.__vnwebCaptureShare = null
}

export function isCaptureShareTokenValid(token: string) {
  const state = getState()
  return Boolean(state && token && token === state.token)
}

export function setCaptureShareFrame(token: string, frame: Uint8Array, top = 0) {
  const state = getState()
  if (!state || token !== state.owner) return false

  trackBackground(state)
  state.top = top
  state.frame = frame
  state.updatedAt = Date.now()
  if (state.audioExpiry) {
    clearTimeout(state.audioExpiry)
    state.audioExpiry = setTimeout(() => stopAudio(state), 5000)
  }
  if (state.mouse) renew(state)
  if (
    state.control &&
    !state.control.starting &&
    Date.now() >= state.control.retryAt &&
    !state.mouse?.available()
  )
    void startMouse(state, state.control)
  return true
}

export function getCaptureShareFrame(token: string) {
  const state = getState()
  if (!state || token !== state.token) return null
  return state.frame
}

export function isCaptureOwner(token: string) {
  return Boolean(token && getState()?.owner === token)
}

function disableMouse(state: CaptureShareState) {
  clearTimeout(state.expiry)
  state.mouse?.close()
  state.mouse = undefined
}
function renew(state: CaptureShareState) {
  clearTimeout(state.expiry)
  state.expiry = setTimeout(() => disableMouse(state), 5000)
}
export async function configureMouse(owner: string, enabled: boolean, target?: string) {
  const state = getState()
  if (!state || state.owner !== owner) return false
  disableMouse(state)
  if (target && target !== state.reference) {
    stopBackground(state)
    state.reference = target
    trackBackground(state)
  }
  state.control = enabled ? { target, starting: false, retryAt: 0 } : undefined
  if (!state.control) return true
  if (!state.frame || Date.now() - state.updatedAt > 5000) return true
  return startMouse(state, state.control)
}
async function startMouse(
  state: CaptureShareState,
  control: NonNullable<CaptureShareState['control']>,
) {
  disableMouse(state)
  control.starting = true
  const mouse = createCaptureMouse(control.target)
  state.mouse = mouse
  renew(state)
  const ready = await mouse.ready
  control.starting = false
  control.retryAt = Date.now() + 3000
  if (ready && state.mouse === mouse) return true
  if (state.mouse === mouse) disableMouse(state)
  return false
}
export async function sendMouse(
  token: string,
  action: 'move' | 'left' | 'doubleLeft' | 'right' | 'check',
  x: number,
  y: number,
) {
  const state = getState()
  if (!state || state.token !== token) return 'expired'
  if (!state.frame || Date.now() - state.updatedAt > 5000) return 'stale'
  if (!state.mouse && !state.control) return 'disabled'
  if (!state.mouse?.available()) return 'unavailable'
  if (state.monitor && !state.control?.target) {
    const [left, top, width, height] = state.monitor
    x = Math.min(1, left + width * x)
    y = Math.min(1, top + height * y)
  }
  return (await state.mouse.send(action, x, y, state.top)) ? 'ok' : 'blocked'
}

function stopAudio(state: CaptureShareState) {
  clearTimeout(state.audioExpiry)
  state.audioExpiry = undefined
  state.audio?.close()
  state.audio = undefined
}
export function setCaptureAudio(owner: string, enabled: boolean) {
  const state = getState()
  if (!state || state.owner !== owner) return false
  state.audioEnabled = enabled
  if (!enabled) stopAudio(state)
  return true
}
export function hasCaptureAudio(token: string) {
  const state = getState()
  return (
    !!state &&
    state.token === token &&
    state.audioEnabled === true &&
    !!state.frame &&
    Date.now() - state.updatedAt < 5000
  )
}
export function subscribeCaptureAudio(token: string, signal: AbortSignal) {
  const state = getState()
  if (!state || !hasCaptureAudio(token) || signal.aborted) return null
  if (!state.audio || state.audio.closed) {
    stopAudio(state)
    state.audio = createLoopback()
    state.audioExpiry = setTimeout(
      () => stopAudio(state),
      Math.max(1, 5000 - (Date.now() - state.updatedAt)),
    )
  }
  return state.audio.subscribe(signal)
}

export function sharedBindings(token: string) {
  const state = getState()
  if (!state || !token || state.token !== token) return null
  return state.bindings ?? []
}
export async function pressBinding(token: string, index: number) {
  const state = getState()
  const item = sharedBindings(token)?.[index]
  if (
    !state ||
    !item ||
    !state.control ||
    !state.frame ||
    Date.now() - state.updatedAt > 5000 ||
    !state.mouse?.available()
  )
    return false
  const keys = parseCombo(item.combo)
  return keys ? state.mouse.press(keys) : false
}
