import fs from 'node:fs'
import path from 'node:path'

import {
  getMetingMediaRef,
  METING_ID_PATTERN,
  METING_SERVERS,
  type MetingServer,
} from '@/features/ost/meting-types'
import { getAssetsDir, getLegacyPublicAssetsDir } from '@/lib/server/runtime-paths.mjs'

export type OstSongDownloadSource =
  | { kind: 'netease'; id: string }
  | { kind: 'meting'; server: MetingServer; id: string }
  | { kind: 'local'; assetPath: string; filePath: string }
  | { kind: 'remote'; url: string }

const NETEASE_PLAYBACK_ID = /\/api\/ost\/netease\/playback\?id=(\d{1,30})(?:&|$)/
const LEGACY_NETEASE_ID = /[?&]id=(\d{1,30})(?:&|$)/

function parseMetingUrlRef(url: string): { server: MetingServer; id: string } | undefined {
  const absolute = getMetingMediaRef(url, 'url')
  if (absolute) return absolute
  try {
    const parsed = new URL(url, 'http://vnweb.local')
    if (parsed.pathname !== '/api/ost/meting') return
    const server = parsed.searchParams.get('server')
    const id = parsed.searchParams.get('id')
    if (
      parsed.searchParams.get('type') !== 'url' ||
      !server ||
      !id ||
      !Object.hasOwn(METING_SERVERS, server) ||
      !METING_ID_PATTERN.test(id)
    ) {
      return
    }
    return { server: server as MetingServer, id }
  } catch {
    return
  }
}

function resolveWithinRoot(rootDir: string, segments: string[]): string | null {
  const resolvedRoot = path.resolve(rootDir)
  const candidate = path.resolve(resolvedRoot, ...segments)
  if (candidate !== resolvedRoot && !candidate.startsWith(resolvedRoot + path.sep)) {
    return null
  }
  return candidate
}

export function resolveLocalOstAsset(assetPath: string): string | null {
  const clean = assetPath.split(/[?#]/)[0]?.trim() ?? ''
  if (!clean.startsWith('/assets/')) return null
  const segments = clean.slice('/assets/'.length).split('/').filter(Boolean)
  if (segments.length === 0 || segments.some((part) => part === '.' || part === '..')) return null

  const candidates = [
    resolveWithinRoot(getAssetsDir(), segments),
    resolveWithinRoot(getLegacyPublicAssetsDir(), segments),
  ]
  return candidates.find((item): item is string => Boolean(item && fs.existsSync(item))) ?? null
}

export function classifyOstSongSource(url: string): OstSongDownloadSource | null {
  const trimmed = url.trim()
  if (!trimmed) return null

  const playbackId = trimmed.match(NETEASE_PLAYBACK_ID)?.[1]
  if (playbackId) return { kind: 'netease', id: playbackId }

  if (trimmed.includes('/song/url/v1')) {
    const legacyId = trimmed.match(LEGACY_NETEASE_ID)?.[1]
    if (legacyId) return { kind: 'netease', id: legacyId }
  }

  const meting = parseMetingUrlRef(trimmed)
  if (meting) return { kind: 'meting', server: meting.server, id: meting.id }

  if (trimmed.startsWith('/assets/')) {
    const filePath = resolveLocalOstAsset(trimmed)
    return filePath
      ? { kind: 'local', assetPath: trimmed.split(/[?#]/)[0] ?? trimmed, filePath }
      : null
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return { kind: 'remote', url: parsed.href }
    }
  } catch {
    return null
  }

  return null
}
