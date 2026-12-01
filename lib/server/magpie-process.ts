import { spawn } from 'node:child_process'
import path from 'node:path'

import { captureWindowsProcessSnapshot } from '@/lib/server/windows-process-inspector'

import type { DetectedWindowItem } from '@/types/magpie'

const QUIT_POLL_INTERVAL_MS = 150
const QUIT_POLL_TIMEOUT_MS = 3000

const IGNORED_WINDOW_CLASS_PREFIXES = ['Magpie_', 'Window_Magpie_']
const IGNORED_WINDOW_CLASSES = new Set([
  'Progman',
  'Shell_TrayWnd',
  'Shell_SecondaryTrayWnd',
  'WorkerW',
  'Windows.UI.Core.CoreWindow',
  'ApplicationFrameWindow',
  'TopLevelWindowForOverflowXamlIsland',
])

const QUIT_MAGPIE_PS_SCRIPT = `
$code = @'
using System;
using System.Runtime.InteropServices;

public static class VnwebMagpieQuit {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  private static extern uint RegisterWindowMessageW(string lpString);

  [DllImport("user32.dll")]
  private static extern bool PostMessageW(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);

  private static readonly IntPtr HWND_BROADCAST = new IntPtr(0xffff);

  public static void Broadcast() {
    uint msg = RegisterWindowMessageW("WM_MAGPIE_QUIT");
    if (msg != 0) {
      PostMessageW(HWND_BROADCAST, msg, IntPtr.Zero, IntPtr.Zero);
    }
  }
}
'@
Add-Type -TypeDefinition $code
[VnwebMagpieQuit]::Broadcast()
`.trim()

const ENUM_WINDOWS_PS_SCRIPT = `
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$code = @'
using System;
using System.Runtime.InteropServices;
using System.Text;

public static class VnwebWindowEnumerator {
  private delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  private const uint PROCESS_QUERY_LIMITED_INFORMATION = 0x1000;

  [DllImport("user32.dll")]
  private static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

  [DllImport("user32.dll")]
  private static extern bool IsWindowVisible(IntPtr hWnd);

  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  private static extern int GetWindowTextLengthW(IntPtr hWnd);

  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  private static extern int GetWindowTextW(IntPtr hWnd, StringBuilder lpString, int nMaxCount);

  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  private static extern int GetClassNameW(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);

  [DllImport("user32.dll")]
  private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

  [DllImport("kernel32.dll", SetLastError = true)]
  private static extern IntPtr OpenProcess(uint dwDesiredAccess, bool bInheritHandle, uint dwProcessId);

  [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
  private static extern bool QueryFullProcessImageNameW(
    IntPtr hProcess,
    uint dwFlags,
    StringBuilder lpExeName,
    ref uint lpdwSize
  );

  [DllImport("kernel32.dll", SetLastError = true)]
  private static extern bool CloseHandle(IntPtr hObject);

  private static string Clean(string value) {
    if (string.IsNullOrEmpty(value)) return "";
    return value.Replace('\\r', ' ').Replace('\\n', ' ').Replace('\\t', ' ').Trim();
  }

  private static string TryGetProcessPath(uint pid) {
    if (pid == 0) return "";
    IntPtr handle = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
    if (handle == IntPtr.Zero) return "";
    try {
      uint capacity = 1024;
      var sb = new StringBuilder((int)capacity);
      if (QueryFullProcessImageNameW(handle, 0, sb, ref capacity)) {
        return Clean(sb.ToString());
      }
      return "";
    } finally {
      CloseHandle(handle);
    }
  }

  public static string Dump() {
    var sb = new StringBuilder();
    EnumWindows((hWnd, lParam) => {
      if (!IsWindowVisible(hWnd)) return true;

      int titleLen = GetWindowTextLengthW(hWnd);
      if (titleLen <= 0) return true;

      var titleSb = new StringBuilder(titleLen + 2);
      GetWindowTextW(hWnd, titleSb, titleSb.Capacity);
      string title = Clean(titleSb.ToString());
      if (string.IsNullOrEmpty(title)) return true;

      var classSb = new StringBuilder(256);
      if (GetClassNameW(hWnd, classSb, classSb.Capacity) <= 0) return true;
      string className = Clean(classSb.ToString());
      if (string.IsNullOrEmpty(className)) return true;

      uint pid = 0;
      GetWindowThreadProcessId(hWnd, out pid);
      if (pid == 0) return true;

      string exePath = TryGetProcessPath(pid);
      sb.Append(hWnd.ToInt64().ToString())
        .Append('\\t')
        .Append(pid)
        .Append('\\t')
        .Append(title)
        .Append('\\t')
        .Append(className)
        .Append('\\t')
        .Append(exePath)
        .Append('\\n');
      return true;
    }, IntPtr.Zero);
    return sb.ToString();
  }
}
'@
Add-Type -TypeDefinition $code
[VnwebWindowEnumerator]::Dump()
`.trim()

export function normalizeWindowsExePath(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) {
    return ''
  }
  return path.win32.normalize(trimmed.replace(/\//g, '\\'))
}

/** 按 Magpie ProfileService.cpp 规则规范化动态生成的窗口类名 */
export function normalizeMagpieWindowClassName(className: string): string {
  const trimmed = className.trim()
  if (!trimmed) return ''

  const wpfMatch = trimmed.match(
    /^HwndWrapper\[(.*);;[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\]$/,
  )
  if (wpfMatch?.[1]) {
    return wpfMatch[1]
  }

  if (/^Chrome_WidgetWin_\d+$/.test(trimmed)) {
    return 'Chrome_WidgetWin_1'
  }

  if (/^XWindow_\d+$/.test(trimmed)) {
    return 'XWindow_0'
  }

  return trimmed
}

export async function isMagpieProcessRunning(exePath: string): Promise<boolean> {
  try {
    const normalizedTarget = normalizeWindowsExePath(exePath).toLowerCase()
    const targetName = normalizedTarget
      ? path.win32.basename(normalizedTarget).toLowerCase()
      : 'magpie.exe'

    const snapshot = await captureWindowsProcessSnapshot()
    return snapshot.some((proc) => {
      const procPath = normalizeWindowsExePath(proc.executablePath).toLowerCase()
      if (normalizedTarget && procPath && procPath === normalizedTarget) {
        return true
      }
      return Boolean(targetName) && proc.name.trim().toLowerCase() === targetName
    })
  } catch {
    return false
  }
}

function escapePowerShellSingleQuoted(value: string): string {
  return value.replace(/'/g, "''")
}

async function runEncodedPowerShell(
  script: string,
  options?: { captureStdout?: boolean; detached?: boolean },
): Promise<string> {
  const encoded = Buffer.from(script, 'utf16le').toString('base64')
  const captureStdout = options?.captureStdout ?? false

  return new Promise<string>((resolve, reject) => {
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
      {
        detached: options?.detached ?? false,
        stdio: captureStdout ? ['ignore', 'pipe', 'pipe'] : 'ignore',
        windowsHide: true,
      },
    )

    const chunks: Buffer[] = []
    if (captureStdout && child.stdout) {
      child.stdout.on('data', (chunk: Buffer) => chunks.push(chunk))
    }

    child.once('error', reject)
    child.once('close', (code) => {
      if (code === 0) {
        resolve(captureStdout ? Buffer.concat(chunks).toString('utf8') : '')
      } else {
        reject(new Error(`PowerShell exited with code ${code ?? 'unknown'}`))
      }
    })
  })
}

async function spawnElevatedViaPowerShell(exePath: string, args: string[] = []): Promise<void> {
  const escapedExe = escapePowerShellSingleQuoted(exePath)
  const escapedCwd = escapePowerShellSingleQuoted(path.win32.dirname(exePath))
  const argClause =
    args.length > 0
      ? ` -ArgumentList @(${args.map((arg) => `'${escapePowerShellSingleQuoted(arg)}'`).join(', ')})`
      : ''
  const script = `Start-Process -FilePath '${escapedExe}' -WorkingDirectory '${escapedCwd}'${argClause}`
  await runEncodedPowerShell(script, { detached: true })
}

export async function spawnWindowsExecutable(exePath: string, args: string[] = []): Promise<void> {
  try {
    await new Promise<void>((resolve, reject) => {
      const child = spawn(/*turbopackIgnore: true*/ exePath, args, {
        cwd: /*turbopackIgnore: true*/ path.win32.dirname(exePath),
        detached: true,
        stdio: 'ignore',
        windowsHide: false,
      })
      child.once('spawn', () => {
        child.unref()
        resolve()
      })
      child.once('error', reject)
    })
  } catch (error) {
    const code = (error as NodeJS.ErrnoException | undefined)?.code
    if (code === 'EACCES') {
      await spawnElevatedViaPowerShell(exePath, args)
      return
    }
    throw error
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

export async function quitMagpieGracefully(exePath: string): Promise<{ exited: boolean }> {
  if (process.platform !== 'win32') {
    return { exited: true }
  }

  if (!(await isMagpieProcessRunning(exePath))) {
    return { exited: true }
  }

  try {
    await runEncodedPowerShell(QUIT_MAGPIE_PS_SCRIPT)
  } catch {
    return { exited: false }
  }

  const deadline = Date.now() + QUIT_POLL_TIMEOUT_MS
  while (Date.now() < deadline) {
    await delay(QUIT_POLL_INTERVAL_MS)
    if (!(await isMagpieProcessRunning(exePath))) {
      await delay(100)
      return { exited: true }
    }
  }

  return { exited: !(await isMagpieProcessRunning(exePath)) }
}

function isIgnoredWindowClass(className: string): boolean {
  if (!className || IGNORED_WINDOW_CLASSES.has(className)) {
    return true
  }
  return IGNORED_WINDOW_CLASS_PREFIXES.some((prefix) => className.startsWith(prefix))
}

export async function listVisibleDesktopWindows(exePath?: string): Promise<DetectedWindowItem[]> {
  if (process.platform !== 'win32') {
    return []
  }

  try {
    const rawOutput = await runEncodedPowerShell(ENUM_WINDOWS_PS_SCRIPT, { captureStdout: true })
    const targetExe = normalizeWindowsExePath(exePath ?? '').toLowerCase()
    const targetName = targetExe ? path.win32.basename(targetExe).toLowerCase() : ''

    const seen = new Set<string>()
    const items: DetectedWindowItem[] = []

    for (const line of rawOutput.split(/\r?\n/)) {
      if (!line.trim()) continue
      const parts = line.split('\t')
      if (parts.length < 5) continue

      const hwnd = parts[0]?.trim() ?? ''
      const pid = Number(parts[1])
      const title = parts[2]?.trim() ?? ''
      const rawClassName = parts[3]?.trim() ?? ''
      const procExePath = normalizeWindowsExePath(parts.slice(4).join('\t'))
      if (!hwnd || !Number.isInteger(pid) || pid <= 0 || !title || !rawClassName) continue
      if (isIgnoredWindowClass(rawClassName)) continue

      const className = normalizeMagpieWindowClassName(rawClassName)
      const dedupeKey = `${className}\u0000${procExePath.toLowerCase()}`
      if (seen.has(dedupeKey)) continue
      seen.add(dedupeKey)

      items.push({
        hwnd,
        pid,
        title,
        className,
        exePath: procExePath,
      })
    }

    items.sort((a, b) => {
      const score = (item: DetectedWindowItem) => {
        if (!targetExe) return 0
        const itemExe = item.exePath.toLowerCase()
        if (itemExe === targetExe) return 2
        if (targetName && path.win32.basename(itemExe).toLowerCase() === targetName) return 1
        return 0
      }
      return score(b) - score(a)
    })

    return items
  } catch (error) {
    console.error('List visible desktop windows failed:', error)
    return []
  }
}
