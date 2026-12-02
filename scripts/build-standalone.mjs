import { execSync } from 'node:child_process'
import fs from 'node:fs'
import { cp, mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { buildCli } from './build-cli.mjs'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const standaloneDir = path.join(repoRoot, '.next', 'standalone')

const PORTABLE_LAUNCHER_BAT = `@echo off
chcp 65001 >nul
setlocal EnableExtensions
set "VNWEB_APP_DIR=%~dp0"
if "%VNWEB_APP_DIR:~-1%"=="\\" set "VNWEB_APP_DIR=%VNWEB_APP_DIR:~0,-1%"
if not defined VNWEB_DATA_DIR set "VNWEB_DATA_DIR=%VNWEB_APP_DIR%\\user-data"

set "NODE_BIN=node"
if exist "%VNWEB_APP_DIR%\\runtime\\node.exe" set "NODE_BIN=%VNWEB_APP_DIR%\\runtime\\node.exe"

if not defined HOSTNAME (
  if defined VNWEB_HOST (
    set "HOSTNAME=%VNWEB_HOST%"
  ) else (
    for /f "usebackq delims=" %%H in (\`"%NODE_BIN%" -e "const fs=require('fs'),p=require('path');let host='0.0.0.0';try{const d=JSON.parse(fs.readFileSync(p.join(process.env.VNWEB_DATA_DIR,'data','settings','general.json'),'utf8').replace(/^\\uFEFF/,''));const list=Array.isArray(d&&d.app&&d.app.allowedIps)?d.app.allowedIps.map((x)=>String(x).trim()).filter(Boolean):[];const isLoop=(r)=>{if(r==='::1'||r==='::1/128'||r==='[::1]'||r==='[::1]/128')return true;const s=r.split('/');if(s.length!==1&&s.length!==2)return false;const a=s[0].replace(/^::ffff:/i,''),o=a.split('.');if(o[0]!=='127'||Math.min(4,Math.max(2,o.length))!==o.length)return false;let w=false;for(const x of o){if(x==='*'){w=true;continue;}if(w||!/^(0|[1-9]\\d{0,2})$/.test(x)||Math.max(255,Number(x))!==255)return false;}if(s.length===1)return o.length===4||w;if(w||o.length!==4)return false;const m=Number(s[1]),lo=s[0].toLowerCase().startsWith('::ffff:')?104:8,hi=s[0].toLowerCase().startsWith('::ffff:')?128:32;return Number.isInteger(m)&&Math.min(hi,Math.max(lo,m))===m;};if(list.length&&list.every(isLoop))host='127.0.0.1';}catch{}console.log(host);"\`) do set "HOSTNAME=%%H"
  )
)
if not defined HOSTNAME set "HOSTNAME=0.0.0.0"

if not defined PORT (
  if defined VNWEB_PORT (
    set "PORT=%VNWEB_PORT%"
  ) else (
    for /f "usebackq delims=" %%P in (\`"%NODE_BIN%" -e "const fs=require('fs'),p=require('path');let port=8999;try{const d=JSON.parse(fs.readFileSync(p.join(process.env.VNWEB_DATA_DIR,'data','settings','general.json'),'utf8').replace(/^\\uFEFF/,''));const v=Number(d&&d.app&&d.app.port);if(Number.isInteger(v)){if(Math.min(65535,Math.max(1024,v))===v){port=v}}}catch{}console.log(port);"\`) do set "PORT=%%P"
  )
)
if not defined PORT set "PORT=8999"

if "%~1"=="" (
  "%NODE_BIN%" "%VNWEB_APP_DIR%\\server.js"
) else (
  "%NODE_BIN%" "%VNWEB_APP_DIR%\\cli\\vnweb-cli.mjs" %*
)
`

async function copyIfExists(src, dest, options = {}) {
  if (!fs.existsSync(src)) return false
  await mkdir(path.dirname(dest), { recursive: true })
  await cp(src, dest, { recursive: true, force: true, ...options })
  return true
}

async function copyLibsqlNativePackages() {
  const srcLibsqlDir = path.join(repoRoot, 'node_modules', '@libsql')
  const destLibsqlDir = path.join(standaloneDir, 'node_modules', '@libsql')
  if (!fs.existsSync(srcLibsqlDir)) return

  const entries = fs.readdirSync(srcLibsqlDir, { withFileTypes: true })
  for (const entry of entries) {
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue
    const destPkg = path.join(destLibsqlDir, entry.name)
    if (!fs.existsSync(destPkg)) {
      await cp(path.join(srcLibsqlDir, entry.name), destPkg, {
        recursive: true,
        force: true,
        dereference: true,
      })
    }
  }
}

const RUNTIME_KEEP_ENTRIES = new Set([
  '.next',
  'cli',
  'data',
  'drizzle',
  'node_modules',
  'package.json',
  'public',
  'server.js',
  'vnweb-portable.bat',
])

async function sanitizePrivateDataFromStandalone() {
  const topEntries = fs.readdirSync(standaloneDir, { withFileTypes: true })
  await Promise.all(
    topEntries
      .filter((entry) => !RUNTIME_KEEP_ENTRIES.has(entry.name))
      .map((entry) => rm(path.join(standaloneDir, entry.name), { recursive: true, force: true })),
  )

  const removablePaths = [
    path.join(standaloneDir, 'data', 'settings'),
    path.join(standaloneDir, 'data', 'services'),
    path.join(standaloneDir, 'public', 'assets'),
  ]

  await Promise.all(removablePaths.map((target) => rm(target, { recursive: true, force: true })))
}

async function main() {
  const skipNextBuild = process.argv.includes('--skip-next-build')
  if (!skipNextBuild) {
    console.log('[1/5] Building Next.js standalone app...')
    execSync('npm run build', { cwd: repoRoot, stdio: 'inherit' })
  }

  const serverEntry = path.join(standaloneDir, 'server.js')
  if (!fs.existsSync(serverEntry)) {
    throw new Error(`找不到 Next.js standalone 入口文件: ${serverEntry}`)
  }

  if (skipNextBuild) await import('./set-standalone-default-host.mjs')

  console.log('[2/5] Copying static assets, public, data/example, and drizzle migrations...')
  await copyIfExists(
    path.join(repoRoot, '.next', 'static'),
    path.join(standaloneDir, '.next', 'static'),
  )

  const legacyPublicAssetsDir = path.resolve(repoRoot, 'public', 'assets')
  await copyIfExists(path.join(repoRoot, 'public'), path.join(standaloneDir, 'public'), {
    filter: (src) => {
      const resolved = path.resolve(src)
      return (
        resolved !== legacyPublicAssetsDir && !resolved.startsWith(legacyPublicAssetsDir + path.sep)
      )
    },
  })

  await copyIfExists(
    path.join(repoRoot, 'data', 'example'),
    path.join(standaloneDir, 'data', 'example'),
  )
  await copyIfExists(path.join(repoRoot, 'drizzle'), path.join(standaloneDir, 'drizzle'))
  await copyLibsqlNativePackages()

  console.log('[3/5] Cleaning private user data from standalone output...')
  await sanitizePrivateDataFromStandalone()

  console.log('[4/5] Building standalone CLI bundle...')
  const cliOut = await buildCli(path.join(standaloneDir, 'cli', 'vnweb-cli.mjs'))
  console.log(`  Built CLI: ${cliOut}`)

  console.log('[5/5] Writing portable launcher...')
  await writeFile(path.join(standaloneDir, 'vnweb-portable.bat'), PORTABLE_LAUNCHER_BAT, 'utf8')

  console.log(`Standalone package ready: ${standaloneDir}`)
}

main().catch((error) => {
  console.error('Build standalone failed:', error)
  process.exit(1)
})
