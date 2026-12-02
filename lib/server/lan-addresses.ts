import os from 'node:os'

const VIRTUAL_INTERFACE_NAME_RE =
  /(vethernet|vmware|vmnet|virtualbox|vbox|wsl|hyper-v|docker|podman|br-|veth|virbr|hamachi|zerotier|tailscale|clash|flclash|mihomo|sing-box|wintun|utun|tun\d*|tap\d*|npcap|loopback|teredo|isatap|bluetooth)/i

const PREFERRED_PHYSICAL_NAME_RE =
  /(ethernet|以太网|wlan|wi-fi|wifi|无线|本地连接|en\d+|eth\d+|wlp|enp)/i

const VIRTUAL_MAC_PREFIXES = new Set([
  '00:15:5d',
  '00:50:56',
  '00:0c:29',
  '00:05:69',
  '08:00:27',
  '0a:00:27',
])

type CandidateIpv4 = {
  address: string
  isVirtual: boolean
  isPreferredPhysicalName: boolean
  isPrivate: boolean
}

function parseIpv4Parts(ip: string): [number, number, number, number] | null {
  const parts = ip.split('.')
  if (parts.length !== 4) return null
  const octets = parts.map((part) => Number(part))
  if (octets.some((num) => !Number.isInteger(num) || num < 0 || num > 255)) {
    return null
  }
  return [octets[0]!, octets[1]!, octets[2]!, octets[3]!]
}

function isExcludedIpv4(ip: string): boolean {
  if (ip === '0.0.0.0') return true
  const octets = parseIpv4Parts(ip)
  if (!octets) return true
  const [a, b] = octets
  if (a === 127) return true
  if (a === 169 && b === 254) return true
  if (a === 198 && (b === 18 || b === 19)) return true
  return false
}

function isRfc1918PrivateIpv4(ip: string): boolean {
  const octets = parseIpv4Parts(ip)
  if (!octets) return false
  const [a, b] = octets
  if (a === 10) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  return false
}

function isVirtualAdapter(name: string, mac: string | undefined): boolean {
  if (VIRTUAL_INTERFACE_NAME_RE.test(name)) return true
  const normalizedMac = (mac ?? '').trim().toLowerCase()
  if (!normalizedMac || normalizedMac === '00:00:00:00:00:00') return true
  const prefix = normalizedMac.slice(0, 8)
  return VIRTUAL_MAC_PREFIXES.has(prefix)
}

function dedupeOrdered(items: readonly string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of items) {
    if (!seen.has(item)) {
      seen.add(item)
      result.push(item)
    }
  }
  return result
}

export function getLocalLanIpv4Addresses(): string[] {
  const interfaces = os.networkInterfaces()
  const candidates: CandidateIpv4[] = []

  for (const [name, entries] of Object.entries(interfaces)) {
    if (!entries) continue
    for (const entry of entries) {
      if (entry.internal) continue
      const family = String(entry.family)
      if (family !== 'IPv4' && family !== '4') continue
      if (isExcludedIpv4(entry.address)) continue
      const normalizedMac = (entry.mac ?? '').trim().toLowerCase()
      if (!normalizedMac || normalizedMac === '00:00:00:00:00:00') continue

      candidates.push({
        address: entry.address,
        isVirtual: isVirtualAdapter(name, entry.mac),
        isPreferredPhysicalName: PREFERRED_PHYSICAL_NAME_RE.test(name),
        isPrivate: isRfc1918PrivateIpv4(entry.address),
      })
    }
  }

  const physical = candidates.filter((item) => !item.isVirtual)
  if (physical.length > 0) {
    physical.sort((a, b) => {
      if (a.isPreferredPhysicalName !== b.isPreferredPhysicalName) {
        return a.isPreferredPhysicalName ? -1 : 1
      }
      if (a.isPrivate !== b.isPrivate) {
        return a.isPrivate ? -1 : 1
      }
      return 0
    })
    return dedupeOrdered(physical.map((item) => item.address))
  }

  const privateFallback = candidates.filter((item) => item.isPrivate)
  if (privateFallback.length > 0) {
    return dedupeOrdered(privateFallback.map((item) => item.address))
  }

  return dedupeOrdered(candidates.map((item) => item.address))
}

export function resolveLanAccessUrls(port: number | null): string[] {
  if (!port || !Number.isInteger(port) || port < 1 || port > 65535) {
    return []
  }
  return getLocalLanIpv4Addresses().map((ip) => `http://${ip}:${port}`)
}
