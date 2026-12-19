import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { promisify } from 'node:util'

import { readPlatformSettings, isVideoCookie } from './platform-settings'
import { normalizePvCover } from './pv-metadata'
import { withVideoCookie } from './video-probe'
import { videoToolsDir } from './video-tools'

function duration(value: unknown) {
  const seconds =
    typeof value === 'string' && /^\d+(:\d+){1,2}$/.test(value)
      ? value.split(':').reduce((n, v) => n * 60 + Number(v), 0)
      : Number(value)
  return Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : null
}

export async function searchBilibili(keyword: string, page: number, signal: AbortSignal) {
  const url = new URL('https://api.bilibili.com/x/web-interface/search/type')
  url.searchParams.set('search_type', 'video')
  url.searchParams.set('keyword', keyword)
  url.searchParams.set('page', String(page))
  url.searchParams.set('page_size', '20')
  const {
    bilibili: { cookie },
  } = await readPlatformSettings()
  if (cookie && !isVideoCookie(cookie)) throw new Error('Invalid cookie')
  const response = await fetch(url, {
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(18000)]),
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Referer: 'https://search.bilibili.com/',
      Cookie: /(^|;\s*)buvid3=/.test(cookie)
        ? cookie
        : [cookie, 'buvid3=' + randomUUID() + 'infoc'].filter(Boolean).join('; '),
    },
  })
  if (!response.ok) throw new Error('Search failed')
  const body = await response.json()
  if (body.code !== 0 || !body.data) throw new Error('Search unavailable')
  const rows: Record<string, unknown>[] = body.data.result ?? []
  const items = rows.flatMap((row) => {
    if (
      typeof row.bvid !== 'string' ||
      !/^BV[\da-zA-Z]{10}$/.test(row.bvid) ||
      typeof row.title !== 'string'
    )
      return []
    return [
      {
        cover: normalizePvCover(row.pic),
        title: row.title
          .replace(/<[^>]*>/g, '')
          .replaceAll('&amp;', '&')
          .replaceAll('&quot;', '"'),
        author: typeof row.author === 'string' ? row.author : '',
        publishedAt:
          typeof row.pubdate === 'number' && row.pubdate > 0
            ? new Date(row.pubdate * 1000).toISOString().slice(0, 10)
            : undefined,
        url: 'https://www.bilibili.com/video/' + row.bvid,
        duration: duration(row.duration),
      },
    ]
  })
  const more = body.data.numPages != null ? page < Number(body.data.numPages) : rows.length >= 20
  return { items, nextPage: more && rows.length ? page + 1 : null }
}

export function searchYoutube(keyword: string, page: number, signal: AbortSignal) {
  const size = 15
  const end = page * size
  return withVideoCookie('youtube', async (file) => {
    const { stdout } = await promisify(execFile)(
      path.join(videoToolsDir(), 'yt-dlp.exe'),
      [
        '--ignore-config',
        '--no-plugin-dirs',
        ...(file ? ['--cookies', file] : []),
        '--encoding',
        'utf-8',
        '--js-runtimes',
        'node:' + process.execPath,
        '--flat-playlist',
        '--playlist-items',
        `${end - size + 1}:${end + 1}`,
        '--dump-single-json',
        '--',
        'ytsearch' + (end + 1) + ':' + keyword,
      ],
      { windowsHide: true, signal, timeout: 35000, maxBuffer: 8 * 1024 * 1024 },
    )
    const rows: Record<string, unknown>[] = JSON.parse(stdout).entries
    const items = rows.slice(0, size).flatMap((row) => {
      if (
        typeof row?.id !== 'string' ||
        !/^[\w-]{11}$/.test(row.id) ||
        typeof row.title !== 'string'
      )
        return []
      return [
        {
          cover: 'https://i.ytimg.com/vi/' + row.id + '/hqdefault.jpg',
          title: row.title,
          author: String(row.channel ?? row.uploader ?? ''),
          url: 'https://www.youtube.com/watch?v=' + row.id,
          duration: duration(row.duration),
        },
      ]
    })
    return { items, nextPage: rows.length > size ? page + 1 : null }
  })
}
