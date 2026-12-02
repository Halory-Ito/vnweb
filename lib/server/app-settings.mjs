import fs from 'node:fs'
import path from 'node:path'

import { getDataSettingsDir } from './runtime-paths.mjs'

export const DEFAULT_APP_PORT = 8999
export const MIN_APP_PORT = 1024
export const MAX_APP_PORT = 65535
export const DEFAULT_APP_HOST = '0.0.0.0'
export const LOOPBACK_APP_HOST = '127.0.0.1'

export function parseValidPort(value) {
  if (typeof value === 'boolean' || value === null || value === undefined) return null
  if (typeof value === 'string' && !value.trim()) return null
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isInteger(num) || num < MIN_APP_PORT || num > MAX_APP_PORT) {
    return null
  }
  return num
}

function parseEnvPort(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  const num = Number(value.trim())
  if (!Number.isInteger(num) || num < 1 || num > MAX_APP_PORT) {
    return null
  }
  return num
}

function readGeneralAppSectionSync() {
  const settingsPath = path.join(getDataSettingsDir(), 'general.json')
  try {
    const content = fs.readFileSync(settingsPath, 'utf8').replace(/^\uFEFF/, '')
    const parsed = JSON.parse(content)
    return parsed && typeof parsed === 'object' && parsed.app && typeof parsed.app === 'object'
      ? parsed.app
      : null
  } catch {
    return null
  }
}

export function readConfiguredAppPortSync() {
  const app = readGeneralAppSectionSync()
  return parseValidPort(app?.port) ?? DEFAULT_APP_PORT
}

export function resolveServerPortSync() {
  return (
    parseEnvPort(process.env.VNWEB_PORT) ??
    parseEnvPort(process.env.PORT) ??
    readConfiguredAppPortSync() ??
    DEFAULT_APP_PORT
  )
}

function isValidIpv4Octet(part) {
  if (!/^(0|[1-9]\d{0,2})$/.test(part)) return false
  const num = Number(part)
  return num >= 0 && num <= 255
}

function isLoopbackRuleSync(raw) {
  if (typeof raw !== 'string') return false
  const trimmed = raw.trim()
  if (!trimmed || trimmed === '*') return false

  const slashIdx = trimmed.indexOf('/')
  const hasPrefix = slashIdx !== -1
  if (hasPrefix && trimmed.indexOf('/', slashIdx + 1) !== -1) return false

  let addr = (hasPrefix ? trimmed.slice(0, slashIdx) : trimmed).trim()
  if (addr.startsWith('[') && addr.endsWith(']')) {
    addr = addr.slice(1, -1).trim()
  }
  const zoneIdx = addr.indexOf('%')
  if (zoneIdx !== -1) {
    addr = addr.slice(0, zoneIdx).trim()
  }

  const prefixText = hasPrefix ? trimmed.slice(slashIdx + 1).trim() : null
  let prefix = null
  if (prefixText !== null) {
    if (!/^(0|[1-9]\d*)$/.test(prefixText)) return false
    prefix = Number(prefixText)
  }

  const lowerAddr = addr.toLowerCase()
  if (lowerAddr === '::1' || lowerAddr === '0:0:0:0:0:0:0:1') {
    return prefix === null || prefix === 128
  }

  const isMappedIpv4 = lowerAddr.startsWith('::ffff:')
  const ipv4Text = isMappedIpv4 ? addr.slice(7) : addr
  const parts = ipv4Text.split('.')
  if (parts[0] !== '127' || parts.length < 2 || parts.length > 4) {
    return false
  }

  let seenWildcard = false
  for (const part of parts) {
    if (part === '*') {
      seenWildcard = true
      continue
    }
    if (seenWildcard || !isValidIpv4Octet(part)) {
      return false
    }
  }

  if (!hasPrefix) {
    return !isMappedIpv4 ? parts.length === 4 || seenWildcard : !seenWildcard && parts.length === 4
  }

  if (seenWildcard || parts.length !== 4) return false
  const minPrefix = isMappedIpv4 ? 104 : 8
  const maxPrefix = isMappedIpv4 ? 128 : 32
  return prefix >= minPrefix && prefix <= maxPrefix
}

export function readConfiguredAppAllowedIpsSync() {
  const app = readGeneralAppSectionSync()
  if (!app || !Array.isArray(app.allowedIps)) return []
  return app.allowedIps
    .filter((item) => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function isLoopbackOnlyAllowedIpsSync(allowedIps) {
  if (!Array.isArray(allowedIps)) return false
  const entries = allowedIps
    .filter((item) => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean)
  if (entries.length === 0) return false
  return entries.every((rule) => isLoopbackRuleSync(rule))
}

export function resolveServerHostSync() {
  const explicitVnwebHost = process.env.VNWEB_HOST?.trim()
  if (explicitVnwebHost) return explicitVnwebHost

  const explicitHostname = process.env.HOSTNAME?.trim()
  if (explicitHostname) return explicitHostname

  return isLoopbackOnlyAllowedIpsSync(readConfiguredAppAllowedIpsSync())
    ? LOOPBACK_APP_HOST
    : DEFAULT_APP_HOST
}
