import { qualityPercent, type CaptureSettings } from './lib/capture-settings'
import { api } from '@/lib/request-utils'

import type { Binding } from './lib/capture-hotkeys'

export type CaptureShareStart = {
  desktop: boolean
  needsTarget: boolean
  windowMode: boolean
  sharing: boolean
  token: string
  urls: string[]
}

export async function startCaptureShareApi(
  settings: CaptureSettings,
  bindings: Binding[],
  reference?: string,
  label?: string,
  monitor?: number[],
) {
  const response = await api.request<{ data: CaptureShareStart }>({
    method: 'post',
    url: '/capture/share',
    data: {
      action: 'start',
      bindings,
      desktop: true,
      mouse: settings.mouse === 'on',
      windowMode: settings.alignment === 'window',
      audio: settings.audio === 'system',
      reference,
      label,
      monitor,
    },
  })
  return response.data.data
}

export async function stopCaptureShareApi(token: string) {
  const response = await api.request<{ data: { sharing: boolean } }>({
    method: 'post',
    url: '/capture/share',
    data: { action: 'stop', token },
  })
  return response.data.data
}

export async function uploadCaptureFrameApi(token: string, frame: Blob, top: number) {
  await api.request({
    method: 'post',
    url: '/capture/frame',
    timeout: 5000,
    data: frame,
    headers: {
      'Content-Type': 'image/jpeg',
      'x-capture-top': String(top),
      'x-capture-token': token,
    },
  })
}

export function captureStreamUrl(token: string) {
  return `/api/capture/stream?token=${encodeURIComponent(token)}`
}

export type MouseInput = {
  action: 'left' | 'doubleLeft' | 'right' | 'move' | 'check'
  x: number
  y: number
}
export function captureMouseApi(
  token: string,
  data: MouseInput | { action: 'configure'; enabled: boolean; target?: string },
) {
  return api.request({
    method: 'post',
    url: '/capture/mouse',
    headers: { 'x-capture-token': token },
    data,
    timeout: 10000,
  })
}

export async function captureWindowsApi(token: string) {
  const res = await api.request<{ id: string; title: string }[]>({
    method: 'post',
    url: '/capture/mouse',
    headers: { 'x-capture-token': token },
    data: { action: 'windows' },
    timeout: 8000,
  })
  return res.data
}

export async function captureInsetApi(label: string, width: number, height: number) {
  const response = await api.request<{ top: number | null }>({
    method: 'post',
    url: '/capture/mouse',
    data: { action: 'inset', label, width, height },
    timeout: 8000,
  })
  return response.data.top
}

export async function openGameCaptureApi(
  key: string,
  signal: AbortSignal,
  settings: CaptureSettings,
) {
  const res = await api.request<ReadableStream<Uint8Array>>({
    method: 'post',
    url: '/capture/game',
    headers: {
      'x-game-capture': key,
      'x-capture-fps': settings.fps,
      'x-capture-quality': String(qualityPercent[settings.quality]),
      'x-capture-cursor': settings.cursor,
    },
    adapter: 'fetch',
    responseType: 'stream',
    signal,
  })
  return res.data
}

export type ShortcutAction =
  | { action: 'load'; legacy: string[] }
  | { action: 'add' | 'remove'; id: string }
export async function captureShortcutsApi(data: ShortcutAction) {
  const result = await api.request<{ data: string[] }>({
    method: 'post',
    url: '/capture/shortcuts',
    data,
  })
  return result.data.data
}

export function configureCaptureAudioApi(token: string, enabled: boolean) {
  return api.request({
    method: 'post',
    url: '/capture/audio',
    headers: { 'x-capture-token': token },
    data: { action: 'configure', enabled },
    timeout: 5000,
  })
}
export async function captureAudioAvailableApi(token: string, signal: AbortSignal) {
  const result = await api.request<{ enabled: boolean }>({
    method: 'post',
    url: '/capture/audio',
    headers: { 'x-capture-token': token },
    data: { action: 'status' },
    signal,
    timeout: 5000,
  })
  return result.data.enabled
}
export async function captureAudioStreamApi(token: string, signal: AbortSignal) {
  const result = await api.request<ReadableStream<Uint8Array>>({
    method: 'post',
    url: '/capture/audio',
    headers: { 'x-capture-token': token },
    data: { action: 'listen' },
    signal,
    adapter: 'fetch',
    responseType: 'stream',
  })
  return result.data
}

export async function captureHotkeysApi(token: string, index?: number) {
  const result = await api.request<Binding[]>({
    method: 'post',
    url: '/capture/hotkeys',
    headers: { 'x-capture-token': token },
    data: index === undefined ? { action: 'list' } : { action: 'press', index },
    timeout: 5000,
  })
  return result.data
}
