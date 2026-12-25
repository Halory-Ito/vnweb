import { execFile, spawn, type ChildProcess } from 'node:child_process'
import fs from 'node:fs'
import { createConnection } from 'node:net'
import path from 'node:path'
import { promisify } from 'node:util'

import { readPlatformSettings, updatePlatformSettings } from '@/lib/server/platform-settings'
import { getDataServicesDir } from '@/lib/server/runtime-paths.mjs'

const execFileAsync = promisify(execFile)

const SDK_PACKAGE_NAME = '@neteasecloudmusicapienhanced/api'
const getSdkDir = () => path.join(getDataServicesDir(), 'netease-enhanced-api')
const DEFAULT_PORT = 3001

type NeteaseSdkRuntime = {
  process: ChildProcess | null
  port: number
  lastError: string | null
}

const globalForNeteaseSdk = globalThis as typeof globalThis & {
  __vnwebNeteaseSdk?: NeteaseSdkRuntime
}

function getRuntime(): NeteaseSdkRuntime {
  if (!globalForNeteaseSdk.__vnwebNeteaseSdk) {
    globalForNeteaseSdk.__vnwebNeteaseSdk = {
      process: null,
      port: DEFAULT_PORT,
      lastError: null,
    }
  }
  return globalForNeteaseSdk.__vnwebNeteaseSdk
}

export type NeteaseSdkStatus = {
  installed: boolean
  version: string | null
  running: boolean
  port: number
  pid: number | null
  endpoint: string
  lastError: string | null
}

function getInstalledPackageJsonPath() {
  return path.join(
    getSdkDir(),
    'node_modules',
    '@neteasecloudmusicapienhanced',
    'api',
    'package.json',
  )
}

function readInstalledVersion(): string | null {
  const pkgPath = getInstalledPackageJsonPath()
  if (!fs.existsSync(pkgPath)) return null
  try {
    const parsed = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as { version?: string }
    return typeof parsed.version === 'string' ? parsed.version : 'unknown'
  } catch {
    return 'unknown'
  }
}

function isProcessAlive(child: ChildProcess | null): boolean {
  return Boolean(child && child.exitCode === null && !child.killed)
}

function normalizePort(port?: number): number {
  if (typeof port === 'number' && Number.isInteger(port) && port >= 1024 && port <= 65535) {
    return port
  }
  return DEFAULT_PORT
}

export function getNeteaseSdkStatus(): NeteaseSdkStatus {
  const runtime = getRuntime()
  const version = readInstalledVersion()
  const running = isProcessAlive(runtime.process)
  if (!running && runtime.process) {
    runtime.process = null
  }

  return {
    installed: Boolean(version),
    version,
    running,
    port: runtime.port,
    pid: running ? (runtime.process?.pid ?? null) : null,
    endpoint: `http://127.0.0.1:${runtime.port}`,
    lastError: runtime.lastError,
  }
}

export async function installNeteaseSdk(): Promise<NeteaseSdkStatus> {
  const runtime = getRuntime()
  runtime.lastError = null
  const sdkDir = getSdkDir()

  await fs.promises.mkdir(sdkDir, { recursive: true })
  const pkgFile = path.join(sdkDir, 'package.json')
  if (!fs.existsSync(pkgFile)) {
    await fs.promises.writeFile(
      pkgFile,
      JSON.stringify({ name: 'vnweb-netease-enhanced-api', private: true }, null, 2),
      'utf-8',
    )
  }

  try {
    if (process.platform === 'win32') {
      await execFileAsync(
        process.env.ComSpec || 'cmd.exe',
        ['/d', '/s', '/c', `npm install ${SDK_PACKAGE_NAME} --no-audit --no-fund`],
        {
          cwd: sdkDir,
          timeout: 180_000,
          windowsHide: true,
        },
      )
    } else {
      await execFileAsync('npm', ['install', SDK_PACKAGE_NAME, '--no-audit', '--no-fund'], {
        cwd: sdkDir,
        timeout: 180_000,
      })
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : '安装 SDK 失败'
    runtime.lastError = message
    throw new Error(`安装 ${SDK_PACKAGE_NAME} 失败: ${message}`)
  }

  return getNeteaseSdkStatus()
}

export async function stopNeteaseSdk(): Promise<NeteaseSdkStatus> {
  const runtime = getRuntime()
  if (isProcessAlive(runtime.process) && runtime.process) {
    runtime.process.kill()
    await new Promise((resolve) => setTimeout(resolve, 300))
  }
  runtime.process = null
  return getNeteaseSdkStatus()
}

export async function resumeNeteaseSdk() {
  const { enhanced } = await readPlatformSettings()
  if (!enhanced.useLocalSdk) return
  const { isPlatformEnabledOnServer } = await import('./platform-visibility')
  if (!(await isPlatformEnabledOnServer('enhanced', 'music-service'))) return
  await startNeteaseSdk()
}

const SDK_START_TIMEOUT_MS = 25_000

function canConnect(port: number) {
  return new Promise<boolean>((resolve) => {
    const socket = createConnection(port, '127.0.0.1')
    function finish(connected: boolean) {
      socket.destroy()
      resolve(connected)
    }
    socket.once('connect', () => finish(true))
    socket.once('error', () => finish(false))
    socket.setTimeout(1000, () => finish(false))
  })
}

function resolveNodeExecutable() {
  const execPath = process.execPath
  return /(^|[\\/])node(\.exe)?$/i.test(execPath) ? execPath : 'node'
}

export async function startNeteaseSdk(port?: number): Promise<NeteaseSdkStatus> {
  const runtime = getRuntime()
  const status = getNeteaseSdkStatus()

  if (!status.installed) {
    throw new Error(`请先安装 ${SDK_PACKAGE_NAME}`)
  }

  const { enhanced } = await readPlatformSettings()
  if (!enhanced.useLocalSdk) {
    throw new Error('请先保存「本地 SDK」调用方式')
  }

  const targetPort = normalizePort(port ?? enhanced.sdkPort)

  if (status.running && runtime.port === targetPort) {
    return status
  }

  if (status.running) {
    await stopNeteaseSdk()
  }

  if (await canConnect(targetPort)) throw new Error('SDK 端口已被占用')
  runtime.lastError = null
  runtime.port = targetPort

  const bootstrapScript = `
const api = require(${JSON.stringify(SDK_PACKAGE_NAME)});
const port = Number(process.env.PORT || ${targetPort});
Promise.resolve(api.serveNcmApi({ port, host: '127.0.0.1' })).catch((err) => {
  console.error(err);
  process.exit(1);
});
`

  const child = spawn(resolveNodeExecutable(), ['-e', bootstrapScript], {
    cwd: getSdkDir(),
    env: { ...process.env, PORT: String(targetPort), HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  })

  let stderrBuffer = ''
  const appendLog = (chunk: Buffer) => {
    const text = chunk.toString('utf-8')
    stderrBuffer = (stderrBuffer + text).slice(-800)
    const trimmed = text.trim()
    if (trimmed) console.warn('[netease-sdk]', trimmed)
  }
  child.stdout?.on('data', appendLog)
  child.stderr?.on('data', appendLog)

  child.once('error', (error) => {
    if (runtime.process !== child) return
    runtime.process = null
    runtime.lastError = error.message
  })

  child.on('exit', (code) => {
    if (runtime.process === child) {
      runtime.process = null
      if (code && code !== 0) {
        runtime.lastError = stderrBuffer.trim() || `进程异常退出（code ${code}）`
      }
    }
  })

  runtime.process = child

  try {
    const deadline = Date.now() + SDK_START_TIMEOUT_MS
    while (runtime.process === child && isProcessAlive(child)) {
      if (await canConnect(targetPort)) {
        if (runtime.process !== child) break
        if (enhanced.sdkPort !== targetPort) {
          await updatePlatformSettings('enhanced', { sdkPort: targetPort })
        }
        return getNeteaseSdkStatus()
      }
      if (Date.now() >= deadline) {
        const detail = stderrBuffer.trim()
        throw new Error(detail ? `SDK 启动超时，端口未就绪：${detail}` : 'SDK 启动超时，端口未就绪')
      }
      await new Promise((resolve) => setTimeout(resolve, 150))
    }
    throw new Error(runtime.lastError || 'SDK 启动期间已退出')
  } catch (error) {
    if (runtime.process === child) await stopNeteaseSdk()
    throw error
  }
}

export async function uninstallNeteaseSdk(): Promise<NeteaseSdkStatus> {
  const runtime = getRuntime()
  await stopNeteaseSdk()
  runtime.lastError = null
  const sdkDir = getSdkDir()

  if (fs.existsSync(sdkDir)) {
    await fs.promises.rm(sdkDir, { recursive: true, force: true })
  }

  return getNeteaseSdkStatus()
}
