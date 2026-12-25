import fs from 'node:fs'

import { classifyOstSongSource } from './ost-song-source'

const MAX_DOWNLOAD_BYTES = 500 * 1024 * 1024

function remoteHeaders(url: string): HeadersInit {
  const headers: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  }
  try {
    const host = new URL(url).hostname
    if (host.endsWith('163.com') || host.endsWith('126.net') || host.endsWith('music.126.net')) {
      headers.Referer = 'https://music.163.com/'
    }
  } catch {
    // Ignore invalid remote URLs; caller already classified them.
  }
  return headers
}

export async function loadOstSongDownloadAudio(input: {
  songUrl: string
  resolved: string
}): Promise<{ buffer: Buffer; contentType: string; url: string } | Response> {
  const source = classifyOstSongSource(input.songUrl)
  if (source?.kind === 'local') {
    const stat = fs.statSync(source.filePath)
    if (stat.size > MAX_DOWNLOAD_BYTES) {
      return Response.json({ error: '音频文件过大，无法下载' }, { status: 413 })
    }
    return {
      buffer: fs.readFileSync(source.filePath),
      contentType: '',
      url: source.filePath,
    }
  }

  if (!/^https?:\/\//i.test(input.resolved)) {
    return Response.json({ error: '无法获取这首曲目的音频' }, { status: 404 })
  }

  const remote = await fetch(input.resolved, {
    redirect: 'follow',
    headers: remoteHeaders(input.resolved),
  })
  if (!remote.ok) {
    return Response.json({ error: '音频下载失败，请稍后重试' }, { status: 502 })
  }

  const contentType = remote.headers.get('content-type') || 'application/octet-stream'
  if (/json|text\/html/i.test(contentType)) {
    return Response.json({ error: '音频下载失败，请稍后重试' }, { status: 502 })
  }

  const length = Number(remote.headers.get('content-length') || 0)
  if (length > MAX_DOWNLOAD_BYTES) {
    return Response.json({ error: '音频文件过大，无法下载' }, { status: 413 })
  }

  const buffer = Buffer.from(await remote.arrayBuffer())
  if (buffer.length > MAX_DOWNLOAD_BYTES) {
    return Response.json({ error: '音频文件过大，无法下载' }, { status: 413 })
  }

  return { buffer, contentType, url: remote.url || input.resolved }
}
