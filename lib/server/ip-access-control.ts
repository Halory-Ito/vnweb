import { subscribe } from 'node:diagnostics_channel'
import fs from 'node:fs'
import path from 'node:path'

import { getDataSettingsDir } from '@/lib/server/runtime-paths.mjs'
import { DEFAULT_ALLOWED_IPS, isIpAllowed, readIpAccessRules } from '@/lib/settings/ip-allowlist'

import type { IncomingMessage, Server, ServerResponse } from 'node:http'
import type { Duplex } from 'node:stream'

const CACHE_TTL_MS = 1000
const FORBIDDEN_MESSAGE = '当前 IP 地址未被允许访问此服务'

type ListenAddress = {
  address: string
  port: number
}

type IpAccessRules = ReturnType<typeof readIpAccessRules>

type IpAccessCache = {
  rules: IpAccessRules
  mtimeMs: number | null
  checkedAt: number
}

type IpAccessControlState = {
  registered: boolean
  wrappedServers: WeakSet<object>
  listenAddress: ListenAddress | null
  cache: IpAccessCache | null
}

const runtimeGlobal = globalThis as typeof globalThis & {
  __vnwebIpAccessControl?: IpAccessControlState
}

function getState(): IpAccessControlState {
  if (!runtimeGlobal.__vnwebIpAccessControl) {
    runtimeGlobal.__vnwebIpAccessControl = {
      registered: false,
      wrappedServers: new WeakSet<object>(),
      listenAddress: null,
      cache: null,
    }
  }
  return runtimeGlobal.__vnwebIpAccessControl
}

function getGeneralSettingsPath(): string {
  return path.join(getDataSettingsDir(), 'general.json')
}

function readSettingsFileMtimeMs(filePath: string): number | null {
  try {
    return fs.statSync(/*turbopackIgnore: true*/ filePath).mtimeMs
  } catch {
    return null
  }
}

function readIpAccessRulesSync(): IpAccessRules {
  const state = getState()
  const now = Date.now()

  if (state.cache && now - state.cache.checkedAt < CACHE_TTL_MS) {
    return state.cache.rules
  }

  const filePath = getGeneralSettingsPath()
  const mtimeMs = readSettingsFileMtimeMs(filePath)

  if (state.cache && state.cache.mtimeMs === mtimeMs) {
    state.cache.checkedAt = now
    return state.cache.rules
  }

  const fallback: IpAccessRules = { allowedIps: DEFAULT_ALLOWED_IPS, blockedIps: [] }
  let rules = fallback
  if (mtimeMs !== null) {
    try {
      const content = fs
        .readFileSync(/*turbopackIgnore: true*/ filePath, 'utf8')
        .replace(/^\uFEFF/, '')
      const parsed = JSON.parse(content) as unknown
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const app = (parsed as Record<string, unknown>).app
        if (app && typeof app === 'object' && !Array.isArray(app)) {
          rules = readIpAccessRules(app as Record<string, unknown>)
        }
      }
    } catch {
      rules = fallback
    }
  }

  state.cache = {
    rules,
    mtimeMs,
    checkedAt: now,
  }
  return rules
}

export function invalidateIpAccessCache(): void {
  getState().cache = null
}

function isRequestAllowed(req: IncomingMessage): boolean {
  const { allowedIps, blockedIps } = readIpAccessRulesSync()
  return isIpAllowed(req.socket.remoteAddress, allowedIps, blockedIps)
}

export function getRuntimeListenAddress(): ListenAddress | null {
  return getState().listenAddress
}

function captureListenAddress(state: IpAccessControlState, server: Server): void {
  try {
    const addr = server.address()
    if (addr && typeof addr === 'object' && typeof addr.address === 'string' && addr.port > 0) {
      state.listenAddress = {
        address: addr.address,
        port: addr.port,
      }
    }
  } catch {
    // Ignore errors when querying server socket address.
  }
}

function sendForbiddenResponse(req: IncomingMessage, res: ServerResponse): void {
  if (res.writableEnded || res.destroyed) return

  if ((req.url ?? '').startsWith('/api/')) {
    res.statusCode = 403
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ error: FORBIDDEN_MESSAGE }))
    return
  }

  res.statusCode = 403
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.end(`403 Forbidden: ${FORBIDDEN_MESSAGE}`)
}

function wrapHttpServer(state: IpAccessControlState, server: Server): void {
  if (state.wrappedServers.has(server)) return
  state.wrappedServers.add(server)
  captureListenAddress(state, server)

  const originalRequestListeners = server.rawListeners('request') as Array<
    (req: IncomingMessage, res: ServerResponse) => void
  >
  if (originalRequestListeners.length > 0) {
    server.removeAllListeners('request')
    server.on('request', (req: IncomingMessage, res: ServerResponse) => {
      if (!isRequestAllowed(req)) {
        sendForbiddenResponse(req, res)
        return
      }

      for (const listener of originalRequestListeners) {
        listener.call(server, req, res)
      }
    })
  }

  const originalUpgradeListeners = server.rawListeners('upgrade') as Array<
    (req: IncomingMessage, socket: Duplex, head: Buffer) => void
  >
  if (originalUpgradeListeners.length > 0) {
    server.removeAllListeners('upgrade')
    server.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
      if (!isRequestAllowed(req)) {
        socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
        socket.destroy()
        return
      }

      for (const listener of originalUpgradeListeners) {
        listener.call(server, req, socket, head)
      }
    })
  }
}

export function registerIpAccessControlGuard(): void {
  const state = getState()
  if (state.registered) return

  subscribe('http.server.request.start', (message) => {
    const { server } = message as { server?: Server }
    if (!server) return
    wrapHttpServer(state, server)
  })
  state.registered = true
}
