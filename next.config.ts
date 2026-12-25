import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import type { NextConfig } from 'next'

const projectRoot = path.dirname(fileURLToPath(import.meta.url))

function getLocalAllowedDevOrigins(): string[] {
  const ips: string[] = []
  const interfaces = os.networkInterfaces()

  for (const entries of Object.values(interfaces)) {
    if (!entries) continue
    for (const entry of entries) {
      if (entry.internal) continue
      if (String(entry.family) !== 'IPv4' && String(entry.family) !== '4') continue
      const mac = (entry.mac ?? '').trim().toLowerCase()
      if (!mac || mac === '00:00:00:00:00:00') continue

      const ip = entry.address
      if (
        ip === '0.0.0.0' ||
        ip.startsWith('127.') ||
        ip.startsWith('169.254.') ||
        ip.startsWith('198.18.') ||
        ip.startsWith('198.19.')
      ) {
        continue
      }
      ips.push(ip)
    }
  }

  return ips
}

const staticAllowedDevOrigins = [
  'http://localhost:8999',
  'http://192.168.1.6:8999',
  'http://192.168.1.6',
  '10.180.55.235',
]

const allowedDevOrigins = Array.from(
  new Set([...staticAllowedDevOrigins, ...getLocalAllowedDevOrigins()]),
)

const nextConfig: NextConfig = {
  /* config options here */
  output: 'standalone',
  outputFileTracingExcludes: {
    '/*': [
      '.agents/**',
      '.claude/**',
      '.git/**',
      '.husky/**',
      '.workbuddy/**',
      'Cargo.lock',
      'Cargo.toml',
      'assets/**',
      'backups/**',
      'crates/**',
      'data/services/**',
      'data/settings/**',
      'docs/**',
      'images/**',
      'local.db*',
      'public/assets/**',
      'target/**',
    ],
  },
  // reactCompiler: true,
  turbopack: {
    root: projectRoot,
  },
  experimental: {
    // 自动按需引入第三方包，大幅缩小打包体积
    optimizePackageImports: [
      'lucide-react',
      'date-fns',
      '@radix-ui/react-icons',
      'lodash-es',
      'motion',
      'radix-ui',
      '@base-ui/react',
    ],
  },
  logging: {
    incomingRequests: false, // 关闭请求日志
  },
  allowedDevOrigins,
  images: {
    formats: ['image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 7,
    localPatterns: [{ pathname: '**', search: '' }, { pathname: '/api/proxy-image' }],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: '**',
      },
    ],
    // unoptimized: true,
  },
  transpilePackages: ['next-mdx-remote'],
  devIndicators: false,
  async redirects() {
    return [
      {
        source: '/game',
        destination: '/game/home',
        permanent: false,
      },
    ]
  },
}

export default nextConfig
