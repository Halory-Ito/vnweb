import { randomUUID } from 'node:crypto'
import { subscribe } from 'node:diagnostics_channel'
import fs from 'node:fs/promises'
import path from 'node:path'

import type { IncomingMessage } from 'node:http'

const loopbackRequestHeader = 'x-vnweb-direct-loopback'
const runtime = globalThis as typeof globalThis & { __vnwebLoopbackRequestToken?: string }
const loopbackAddresses = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const forwardingHeaders = [
  'forwarded',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-real-ip',
  'via',
]

export function registerLocalGameRequestGuard(): void {
  if (runtime.__vnwebLoopbackRequestToken) return

  const token = randomUUID()
  // Node exposes the real socket before Next.js adds forwarding headers or builds a Request.
  subscribe('http.server.request.start', (message) => {
    const { request } = message as { request: IncomingMessage }
    const { headers, socket } = request
    delete headers[loopbackRequestHeader]
    if (
      socket.remoteAddress &&
      loopbackAddresses.has(socket.remoteAddress) &&
      !forwardingHeaders.some((header) => header in headers)
    ) {
      headers[loopbackRequestHeader] = token
    }
  })
  runtime.__vnwebLoopbackRequestToken = token
}

export function isLocalGameRequest(request: Request): boolean {
  if (request.headers.get(loopbackRequestHeader) !== runtime.__vnwebLoopbackRequestToken) {
    return false
  }

  const host = request.headers.get('host')
  const origin = request.headers.get('origin')
  const fetchSite = request.headers.get('sec-fetch-site')
  if (!host || !/^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/i.test(host)) {
    return false
  }
  if (!origin || (fetchSite && fetchSite !== 'same-origin')) {
    return false
  }

  try {
    const url = new URL(origin)
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      origin === new URL(url.protocol + '//' + host).origin
    )
  } catch {
    return false
  }
}

function normalizeLocalGameExecutable(value: string): string | null {
  const input = value.trim().replaceAll('/', '\\')
  // Keep Windows device and alternate stream syntax out of Explorer arguments.
  // oxlint-disable-next-line no-control-regex
  if (!/^[a-z]:\\[^<>:"|?*\x00-\x1f\u202a-\u202e\u2066-\u2069]+$/i.test(input)) {
    return null
  }

  const normalized = path.win32.normalize(input)
  return path.win32.extname(normalized).toLowerCase() === '.exe' ? normalized : null
}

export async function resolveLocalGameExecutable(value: string): Promise<string | null> {
  const input = normalizeLocalGameExecutable(value)
  if (!input) return null

  try {
    const resolved = normalizeLocalGameExecutable(
      await fs.realpath(/*turbopackIgnore: true*/ input),
    )
    if (!resolved) return null
    return (await fs.stat(/*turbopackIgnore: true*/ resolved)).isFile() ? resolved : null
  } catch {
    return null
  }
}
