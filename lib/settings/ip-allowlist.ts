export const DEFAULT_ALLOWED_IPS: string[] = ['*']
export const MAX_ALLOWED_IP_RULES = 200

const IPV4_OCTET_RE = /^(0|[1-9]\d{0,2})$/
const PREFIX_RE = /^(0|[1-9]\d*)$/

function parseIpv4Octets(value: string): [number, number, number, number] | null {
  const parts = value.split('.')
  if (parts.length !== 4) return null

  const octets: number[] = []
  for (const part of parts) {
    if (!IPV4_OCTET_RE.test(part)) return null
    const num = Number(part)
    if (num < 0 || num > 255) return null
    octets.push(num)
  }

  return [octets[0]!, octets[1]!, octets[2]!, octets[3]!]
}

function octetsToUint32(octets: readonly [number, number, number, number]): number {
  return ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0
}

function formatIpv4(octets: readonly [number, number, number, number]): string {
  return `${octets[0]}.${octets[1]}.${octets[2]}.${octets[3]}`
}

function parseIpv6GroupList(section: string): number[] | null {
  if (!section) return []
  const parts = section.split(':')
  const words: number[] = []

  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i]!
    if (!part) return null

    if (part.includes('.')) {
      if (i !== parts.length - 1) return null
      const ipv4 = parseIpv4Octets(part)
      if (!ipv4) return null
      words.push((ipv4[0] << 8) | ipv4[1], (ipv4[2] << 8) | ipv4[3])
      continue
    }

    if (!/^[0-9a-fA-F]{1,4}$/.test(part)) return null
    words.push(Number.parseInt(part, 16))
  }

  return words
}

function parseIpv6Words(value: string): number[] | null {
  if (!value || value.includes(':::')) return null

  const compressionParts = value.split('::')
  if (compressionParts.length > 2) return null

  if (compressionParts.length === 1) {
    const words = parseIpv6GroupList(compressionParts[0]!)
    return words && words.length === 8 ? words : null
  }

  const head = parseIpv6GroupList(compressionParts[0]!)
  const tail = parseIpv6GroupList(compressionParts[1]!)
  if (!head || !tail) return null

  const missing = 8 - (head.length + tail.length)
  if (missing < 1) return null

  return [...head, ...Array<number>(missing).fill(0), ...tail]
}

function extractIpv4FromMappedWords(
  words: readonly number[],
): [number, number, number, number] | null {
  const isMapped =
    words[0] === 0 &&
    words[1] === 0 &&
    words[2] === 0 &&
    words[3] === 0 &&
    words[4] === 0 &&
    words[5] === 0xffff
  if (!isMapped) return null

  const hi = words[6]!
  const lo = words[7]!
  return [(hi >>> 8) & 0xff, hi & 0xff, (lo >>> 8) & 0xff, lo & 0xff]
}

function formatIpv6Canonical(words: readonly number[]): string {
  let bestStart = -1
  let bestLen = 0
  let curStart = -1
  let curLen = 0

  for (let i = 0; i < 8; i += 1) {
    if (words[i] === 0) {
      if (curStart === -1) {
        curStart = i
        curLen = 1
      } else {
        curLen += 1
      }
      if (curLen > bestLen) {
        bestStart = curStart
        bestLen = curLen
      }
    } else {
      curStart = -1
      curLen = 0
    }
  }

  if (bestLen < 2) {
    return words.map((word) => word.toString(16)).join(':')
  }

  const left = words
    .slice(0, bestStart)
    .map((word) => word.toString(16))
    .join(':')
  const right = words
    .slice(bestStart + bestLen)
    .map((word) => word.toString(16))
    .join(':')

  if (!left && !right) return '::'
  if (!left) return `::${right}`
  if (!right) return `${left}::`
  return `${left}::${right}`
}

function stripIpWrappers(raw: string): string {
  let text = raw.trim()
  if (text.startsWith('[') && text.endsWith(']')) {
    text = text.slice(1, -1).trim()
  }
  const zoneIndex = text.indexOf('%')
  if (zoneIndex !== -1) {
    text = text.slice(0, zoneIndex).trim()
  }
  return text
}

export function normalizeClientIp(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null
  const clean = stripIpWrappers(raw)
  if (!clean) return null

  const ipv4 = parseIpv4Octets(clean)
  if (ipv4) {
    return formatIpv4(ipv4)
  }

  const ipv6Words = parseIpv6Words(clean)
  if (!ipv6Words) return null

  const mappedIpv4 = extractIpv4FromMappedWords(ipv6Words)
  if (mappedIpv4) {
    return formatIpv4(mappedIpv4)
  }

  return formatIpv6Canonical(ipv6Words)
}

export function isLoopbackIp(ip: string): boolean {
  const normalized = normalizeClientIp(ip)
  if (!normalized) return false

  if (normalized === '::1') return true
  const ipv4 = parseIpv4Octets(normalized)
  return ipv4 !== null && ipv4[0] === 127
}

export function isLoopbackListenHost(host: string | null | undefined): boolean {
  if (typeof host !== 'string') return false
  const clean = stripIpWrappers(host).toLowerCase()
  if (!clean) return false
  if (clean === 'localhost') return true
  return isLoopbackIp(clean)
}

function parseIpv4Wildcard(value: string): number[] | null {
  const parts = value.split('.')
  if (parts.length < 2 || parts.length > 4 || !parts.includes('*')) {
    return null
  }

  const prefixOctets: number[] = []
  let seenWildcard = false

  for (const part of parts) {
    if (part === '*') {
      seenWildcard = true
      continue
    }
    if (seenWildcard || !IPV4_OCTET_RE.test(part)) {
      return null
    }
    const num = Number(part)
    if (num < 0 || num > 255) return null
    prefixOctets.push(num)
  }

  if (prefixOctets.length === 0) return null
  return prefixOctets
}

export function normalizeAllowedIpRule(raw: string): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (trimmed === '*') return '*'

  const slashIndex = trimmed.indexOf('/')
  if (slashIndex !== -1) {
    if (trimmed.indexOf('/', slashIndex + 1) !== -1) return null
    const addrPart = stripIpWrappers(trimmed.slice(0, slashIndex))
    const prefixPart = trimmed.slice(slashIndex + 1).trim()
    if (!addrPart || !PREFIX_RE.test(prefixPart)) return null

    const prefix = Number(prefixPart)
    const ipv4 = parseIpv4Octets(addrPart)
    if (ipv4) {
      if (prefix < 0 || prefix > 32) return null
      return `${formatIpv4(ipv4)}/${prefix}`
    }

    const ipv6Words = parseIpv6Words(addrPart)
    if (!ipv6Words || prefix < 0 || prefix > 128) return null

    const mappedIpv4 = extractIpv4FromMappedWords(ipv6Words)
    if (mappedIpv4 && prefix >= 96) {
      return `${formatIpv4(mappedIpv4)}/${prefix - 96}`
    }

    return `${formatIpv6Canonical(ipv6Words)}/${prefix}`
  }

  if (trimmed.includes('*')) {
    const wildcardOctets = parseIpv4Wildcard(trimmed)
    if (!wildcardOctets) return null
    return `${wildcardOctets.join('.')}.*`
  }

  return normalizeClientIp(trimmed)
}

function finalizeAllowedIpRules(
  tokens: readonly string[],
): { ok: true; value: string[] } | { ok: false; error: string } {
  if (tokens.length === 0) {
    return { ok: true, value: [] }
  }

  if (tokens.includes('*')) {
    if (tokens.some((token) => token !== '*')) {
      return {
        ok: false,
        error: '使用 * 表示允许所有 IP 时，请勿同时填写其他地址',
      }
    }
    return { ok: true, value: ['*'] }
  }

  const normalizedRules: string[] = []
  const seen = new Set<string>()

  for (const token of tokens) {
    const normalized = normalizeAllowedIpRule(token)
    if (!normalized) {
      return {
        ok: false,
        error: `无效的 IP 地址或网段格式：${token}`,
      }
    }
    if (!seen.has(normalized)) {
      seen.add(normalized)
      normalizedRules.push(normalized)
      if (normalizedRules.length > MAX_ALLOWED_IP_RULES) {
        return {
          ok: false,
          error: `最多支持配置 ${MAX_ALLOWED_IP_RULES} 条 IP 规则`,
        }
      }
    }
  }

  return { ok: true, value: normalizedRules }
}

export function parseAllowedIpsInput(
  input: string,
): { ok: true; value: string[] } | { ok: false; error: string } {
  if (typeof input !== 'string') {
    return { ok: false, error: 'IP 规则格式无效' }
  }

  const tokens = input
    .split(/[\s,，;；、]+/)
    .map((token) => token.trim())
    .filter(Boolean)

  return finalizeAllowedIpRules(tokens)
}

export function validateAllowedIpsArray(
  input: unknown,
): { ok: true; value: string[] } | { ok: false; error: string } {
  if (!Array.isArray(input)) {
    return { ok: false, error: 'IP 列表格式无效' }
  }

  const tokens: string[] = []
  for (const item of input) {
    if (typeof item !== 'string') {
      return { ok: false, error: 'IP 列表格式无效' }
    }
    const trimmed = item.trim()
    if (trimmed) {
      tokens.push(trimmed)
    }
  }

  return finalizeAllowedIpRules(tokens)
}

export function readIpAccessRules(settings: Record<string, unknown>) {
  const allowed = validateAllowedIpsArray(
    settings.allowedIps === undefined ? DEFAULT_ALLOWED_IPS : settings.allowedIps,
  )
  const blocked = validateAllowedIpsArray(
    settings.blockedIps === undefined ? [] : settings.blockedIps,
  )
  const hasValidBlacklist = blocked.ok && !blocked.value.includes('*')
  const allowedIps =
    allowed.ok && (hasValidBlacklist || !allowed.value.includes('*')) ? allowed.value : []

  return { allowedIps, blockedIps: hasValidBlacklist ? blocked.value : [] }
}

export function normalizeAllowedIps(input: unknown): string[] {
  if (!Array.isArray(input)) return []

  const tokens: string[] = []
  for (const item of input) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim()
    if (trimmed) {
      tokens.push(trimmed)
    }
  }

  if (tokens.includes('*')) return tokens.every((token) => token === '*') ? ['*'] : []

  const normalizedRules: string[] = []
  const seen = new Set<string>()

  for (const token of tokens) {
    const normalized = normalizeAllowedIpRule(token)
    if (!normalized || normalized === '*' || seen.has(normalized)) continue
    seen.add(normalized)
    normalizedRules.push(normalized)
    if (normalizedRules.length >= MAX_ALLOWED_IP_RULES) break
  }

  return normalizedRules
}

function isRuleLoopbackOnly(rule: string): boolean {
  const normalized = normalizeAllowedIpRule(rule)
  if (!normalized || normalized === '*') return false

  const slashIndex = normalized.indexOf('/')
  if (slashIndex !== -1) {
    const addr = normalized.slice(0, slashIndex)
    const prefix = Number(normalized.slice(slashIndex + 1))

    const ipv4 = parseIpv4Octets(addr)
    if (ipv4) {
      return prefix >= 8 && ipv4[0] === 127
    }

    const ipv6 = parseIpv6Words(addr)
    if (ipv6) {
      return prefix === 128 && formatIpv6Canonical(ipv6) === '::1'
    }

    return false
  }

  if (normalized.includes('*')) {
    const wildcardOctets = parseIpv4Wildcard(normalized)
    return wildcardOctets !== null && wildcardOctets[0] === 127
  }

  return isLoopbackIp(normalized)
}

export function isLoopbackOnlyAllowedIps(allowedIps: readonly string[]): boolean {
  return allowedIps.every((rule) => isRuleLoopbackOnly(rule))
}

function matchIpv4Cidr(
  clientIpv4: readonly [number, number, number, number],
  ruleIpv4: readonly [number, number, number, number],
  prefix: number,
): boolean {
  if (prefix === 0) return true
  const mask = (0xffffffff << (32 - prefix)) >>> 0
  return (octetsToUint32(clientIpv4) & mask) >>> 0 === (octetsToUint32(ruleIpv4) & mask) >>> 0
}

function matchIpv6Cidr(
  clientWords: readonly number[],
  ruleWords: readonly number[],
  prefix: number,
): boolean {
  const fullWords = Math.floor(prefix / 16)
  for (let i = 0; i < fullWords; i += 1) {
    if (clientWords[i] !== ruleWords[i]) return false
  }

  const remainderBits = prefix % 16
  if (remainderBits === 0) return true

  const mask = (0xffff << (16 - remainderBits)) & 0xffff
  return (clientWords[fullWords]! & mask) === (ruleWords[fullWords]! & mask)
}

function doesRuleMatchNormalizedIp(rule: string, clientIp: string): boolean {
  if (rule === '*') return true

  const clientIpv4 = parseIpv4Octets(clientIp)
  const clientIpv6 = clientIpv4 ? null : parseIpv6Words(clientIp)

  const slashIndex = rule.indexOf('/')
  if (slashIndex !== -1) {
    const addr = rule.slice(0, slashIndex)
    const prefix = Number(rule.slice(slashIndex + 1))

    if (clientIpv4) {
      const ruleIpv4 = parseIpv4Octets(addr)
      return ruleIpv4 !== null && matchIpv4Cidr(clientIpv4, ruleIpv4, prefix)
    }
    if (clientIpv6) {
      const ruleIpv6 = parseIpv6Words(addr)
      return ruleIpv6 !== null && matchIpv6Cidr(clientIpv6, ruleIpv6, prefix)
    }
    return false
  }

  if (rule.includes('*')) {
    if (!clientIpv4) return false
    const wildcardOctets = parseIpv4Wildcard(rule)
    if (!wildcardOctets) return false
    return wildcardOctets.every((octet, index) => clientIpv4[index] === octet)
  }

  return rule === clientIp
}

export function isIpAllowed(
  rawClientIp: string | null | undefined,
  allowedIps: readonly string[],
  blockedIps: readonly string[] = [],
): boolean {
  const clientIp = normalizeClientIp(rawClientIp)
  if (!clientIp) return false
  if (isLoopbackIp(clientIp)) return true

  const allowAllMachines = allowedIps.includes('*')
  const rules = allowAllMachines ? blockedIps : allowedIps
  const matches = rules.some((rule) => {
    const normalizedRule = normalizeAllowedIpRule(rule)
    return normalizedRule ? doesRuleMatchNormalizedIp(normalizedRule, clientIp) : false
  })
  return allowAllMachines ? !matches : matches
}

export function formatAllowedIpsForInput(allowedIps: readonly string[]): string {
  return allowedIps.join('\n')
}

export function areAllowedIpsEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false
  }
  return true
}
