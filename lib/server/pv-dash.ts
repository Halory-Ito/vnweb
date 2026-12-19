import { randomUUID } from 'node:crypto'

import { probeVideo, videoSummary } from './video-probe'
import { withVideoProbe } from './video-tools'
import { parseVideoLink } from '@/lib/video-link'

type Source = {
  url: string
  headers: Record<string, string>
  codec: string
  height: number
  width: number
  bandwidth: number
}
type Track = Source & { start: number; end: number }
type Session = { xml: string; tracks: Track[]; expires: number }
const shared = globalThis as typeof globalThis & { pvDashSessions?: Map<string, Session> }
const sessions = (shared.pvDashSessions ??= new Map<string, Session>())
const lifetime = 30 * 60 * 1000

export function getSession(id: string) {
  const session = sessions.get(id)
  if (!session || session.expires < Date.now()) {
    sessions.delete(id)
    return
  }
  session.expires = Date.now() + lifetime
  return session
}

type Format = {
  url?: string
  ext?: string
  vcodec?: string
  acodec?: string
  has_drm?: boolean
  protocol?: string
  http_headers?: Record<string, string>
  width?: number
  height?: number
  tbr?: number
}
function source(f: Format, platform: string): Source | null {
  if (!f.url || f.has_drm || !URL.canParse(f.url)) return null
  const url = new URL(f.url)
  if (url.protocol !== 'https:' || url.port || url.username || url.password) return null
  const bili = platform === 'bilibili'
  if (
    !(bili ? /\.(bilivideo\.(com|cn)|akamaized\.net)$/ : /\.googlevideo\.com$/).test(url.hostname)
  )
    return null
  const audio = f.vcodec === 'none' && f.ext === 'm4a'
  if (!audio && (f.acodec !== 'none' || f.ext !== 'mp4' || !f.height || !f.width)) return null
  const codec = audio ? f.acodec : f.vcodec
  if (!codec || !(audio ? /^mp4a\.40\.\d+$/ : /^avc1\.[\da-f]{6}$/i).test(codec)) return null
  const headers: Record<string, string> = { 'Accept-Encoding': 'identity' }
  if (bili) headers.Referer = 'https://www.bilibili.com/'
  if (f.http_headers?.['User-Agent']) headers['User-Agent'] = f.http_headers['User-Agent']
  const height = audio ? 0 : Number(f.height)
  return {
    url: f.url,
    headers,
    codec,
    height,
    width: Number(f.width) || 0,
    bandwidth: Math.round(Number(f.tbr) * 1000) || (height ? height * 2500 : 128000),
  }
}

export function readRange(track: Source, range: string, signal: AbortSignal) {
  return fetch(track.url, {
    headers: { ...track.headers, Range: range },
    cache: 'no-store',
    redirect: 'error',
    signal,
  })
}

// SegmentBase needs the exact byte offsets of the top-level MP4 index.
async function inspect(track: Source, signal: AbortSignal): Promise<Track | null> {
  try {
    const response = await readRange(
      track,
      'bytes=0-65535',
      AbortSignal.any([signal, AbortSignal.timeout(9000)]),
    )
    if (
      response.status !== 206 ||
      !/^bytes 0-\d+\/\d+$/.test(response.headers.get('content-range') ?? '')
    ) {
      await response.body?.cancel()
      return null
    }
    const bytes = Buffer.from(await response.arrayBuffer())
    let moov = false
    for (let pos = 0; pos + 8 <= bytes.length; ) {
      const size = bytes.readUInt32BE(pos)
      const type = bytes.toString('ascii', pos + 4, pos + 8)
      if (size < 8) return null
      if (type === 'moov') moov = true
      if (type === 'sidx' && moov) return { ...track, start: pos, end: pos + size - 1 }
      pos += size
    }
  } catch {
    signal.throwIfAborted()
  }
  return null
}

export async function createDashSession(
  video: NonNullable<ReturnType<typeof parseVideoLink>>,
  signal: AbortSignal,
) {
  const result = (await withVideoProbe(() => probeVideo(video.url, signal))) as Record<
    string,
    unknown
  >
  const publication = videoSummary(result)
  const manifest = await buildManifest(video.platform, result, signal)
  return { manifest, publication }
}

async function buildManifest(
  platform: 'youtube' | 'bilibili',
  result: Record<string, unknown>,
  signal: AbortSignal,
) {
  const info = result as {
    duration: number
    formats: Format[]
  }
  if (!Number.isFinite(info.duration) || info.duration <= 0 || !Array.isArray(info.formats))
    return null
  const choices = new Map<number, Source>()
  for (const format of info.formats) {
    const candidate = source(format, platform)
    if (candidate) choices.set(candidate.height, candidate)
  }
  if (!choices.has(0) || choices.size < 2) return null
  const inspected = await Promise.all(
    [...choices.values()].slice(0, 12).map((track) => inspect(track, signal)),
  )
  const tracks = inspected.filter((t): t is Track => !!t).sort((a, b) => a.height - b.height)
  if (tracks.length < 2 || tracks[0].height !== 0) return null
  const id = randomUUID()
  const representations = tracks.map(
    (
      t,
      i,
    ) => `<Representation id="${i}" bandwidth="${t.bandwidth}" codecs="${t.codec}" ${t.height ? `width="${t.width}" height="${t.height}"` : ''}>
 <BaseURL>/api/pv/dash?id=${id}&amp;track=${i}</BaseURL>
 <SegmentBase indexRange="${t.start}-${t.end}"><Initialization range="0-${t.start - 1}"/></SegmentBase></Representation>`,
  )
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
 <MPD xmlns="urn:mpeg:dash:schema:mpd:2011" type="static" profiles="urn:mpeg:dash:profile:isoff-on-demand:2011" mediaPresentationDuration="PT${info.duration}S" minBufferTime="PT1.5S">
 <Period start="PT0S">
 <AdaptationSet id="1" contentType="audio" mimeType="audio/mp4">${representations[0]}</AdaptationSet>
 <AdaptationSet id="2" contentType="video" mimeType="video/mp4" subsegmentAlignment="true">${representations.slice(1).join('')}</AdaptationSet>
 </Period></MPD>`
  for (const [key, state] of sessions) if (state.expires < Date.now()) sessions.delete(key)
  if (sessions.size >= 64) sessions.delete(sessions.keys().next().value!)
  sessions.set(id, { xml, tracks, expires: Date.now() + lifetime })
  return '/api/pv/dash?id=' + id
}
