const useColor = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR

const wrapAnsi = (code: string, text: string) => (useColor ? `\x1b[${code}m${text}\x1b[0m` : text)

export const style = {
  bold: (text: string) => wrapAnsi('1', text),
  dim: (text: string) => wrapAnsi('2', text),
  cyan: (text: string) => wrapAnsi('36', text),
  green: (text: string) => wrapAnsi('32', text),
  yellow: (text: string) => wrapAnsi('33', text),
  magenta: (text: string) => wrapAnsi('35', text),
  red: (text: string) => wrapAnsi('31', text),
  boldCyan: (text: string) => wrapAnsi('1;36', text),
  boldGreen: (text: string) => wrapAnsi('1;32', text),
}

// eslint-disable-next-line no-control-regex
const ANSI_ESCAPE_PATTERN = /\x1b\[[0-9;]*m/g

export function stripAnsi(text: string): string {
  return text.replace(ANSI_ESCAPE_PATTERN, '')
}

function isWideCodePoint(code: number): boolean {
  return (
    code >= 0x1100 &&
    (code <= 0x115f ||
      code === 0x2329 ||
      code === 0x232a ||
      (code >= 0x2e80 && code <= 0xa4cf && code !== 0x303f) ||
      (code >= 0xac00 && code <= 0xd7a3) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xfe10 && code <= 0xfe19) ||
      (code >= 0xfe30 && code <= 0xfe6f) ||
      (code >= 0xff00 && code <= 0xff60) ||
      (code >= 0xffe0 && code <= 0xffe6) ||
      (code >= 0x1f300 && code <= 0x1f64f) ||
      (code >= 0x1f900 && code <= 0x1f9ff) ||
      (code >= 0x20000 && code <= 0x3fffd))
  )
}

export function getDisplayWidth(text: string): number {
  const plain = stripAnsi(text)
  let width = 0
  for (const ch of plain) {
    const code = ch.codePointAt(0) ?? 0
    if (code === 0) continue
    width += isWideCodePoint(code) ? 2 : 1
  }
  return width
}

export function truncateDisplay(text: string, maxWidth: number): string {
  if (maxWidth <= 0) return ''
  if (getDisplayWidth(text) <= maxWidth) return text
  if (maxWidth === 1) return '…'

  const plain = stripAnsi(text)
  let result = ''
  let width = 0
  for (const ch of plain) {
    const charWidth = isWideCodePoint(ch.codePointAt(0) ?? 0) ? 2 : 1
    if (width + charWidth > maxWidth - 1) break
    result += ch
    width += charWidth
  }
  return `${result}…`
}

export function padDisplay(text: string, width: number, align: 'left' | 'right' = 'left'): string {
  const visible = getDisplayWidth(text)
  const padSize = Math.max(0, width - visible)
  const padding = ' '.repeat(padSize)
  return align === 'right' ? `${padding}${text}` : `${text}${padding}`
}

export type TableColumn = {
  header: string
  align?: 'left' | 'right'
  minWidth?: number
  maxWidth?: number
  flex?: boolean
}

export function renderBoxTable(columns: TableColumn[], rows: string[][]): string {
  const terminalWidth = Math.max(60, Math.min(process.stdout.columns || 100, 140))

  const widths = columns.map((col, idx) => {
    const contentMax = rows.reduce(
      (max, row) => Math.max(max, getDisplayWidth(row[idx] ?? '')),
      getDisplayWidth(col.header),
    )
    const min = col.minWidth ?? getDisplayWidth(col.header)
    const clamped = col.maxWidth ? Math.min(contentMax, col.maxWidth) : contentMax
    return Math.max(min, clamped)
  })

  // Fit flexible column(s) to terminal width so borders never wrap
  const chromeWidth = columns.length * 3 + 1
  const totalWidth = chromeWidth + widths.reduce((sum, w) => sum + w, 0)
  if (totalWidth > terminalWidth) {
    let overflow = totalWidth - terminalWidth
    const flexIndices = columns.map((col, idx) => (col.flex ? idx : -1)).filter((idx) => idx >= 0)
    const targetIndices = flexIndices.length > 0 ? flexIndices : [widths.length - 1]
    for (const idx of targetIndices) {
      if (overflow <= 0) break
      const floor = columns[idx].minWidth ?? 10
      const reducible = Math.max(0, widths[idx] - floor)
      const cut = Math.min(reducible, overflow)
      widths[idx] -= cut
      overflow -= cut
    }
  }

  const border = (left: string, mid: string, right: string) =>
    style.dim(`${left}${widths.map((w) => '─'.repeat(w + 2)).join(mid)}${right}`)

  const formatRow = (cells: string[], isHeader = false) => {
    const sep = style.dim('│')
    const rendered = cells.map((cell, idx) => {
      const col = columns[idx]
      const fitted = truncateDisplay(cell, widths[idx])
      const padded = padDisplay(fitted, widths[idx], col.align ?? 'left')
      return ` ${isHeader ? style.bold(padded) : padded} `
    })
    return `${sep}${rendered.join(sep)}${sep}`
  }

  const lines = [
    border('┌', '┬', '┐'),
    formatRow(
      columns.map((c) => c.header),
      true,
    ),
    border('├', '┼', '┤'),
    ...rows.map((row) => formatRow(row)),
    border('└', '┴', '┘'),
  ]

  return lines.join('\n')
}

export function formatDuration(seconds: number): string {
  const value = Math.max(0, Math.floor(seconds))
  const h = Math.floor(value / 3600)
  const m = Math.floor((value % 3600) / 60)
  const s = value % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function formatCompactDuration(seconds: number): string {
  const value = Math.max(0, Math.floor(seconds))
  if (value <= 0) return style.dim('—')
  const h = Math.floor(value / 3600)
  const m = Math.floor((value % 3600) / 60)
  if (h === 0) return `${Math.max(1, m)}m`
  return `${h}h ${String(m).padStart(2, '0')}m`
}

export function formatDateOnly(value: string): string {
  if (!value) return style.dim('—')
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return style.dim('—')
  return date.toISOString().slice(0, 10)
}

export function formatGameStatus(status: number, isRunning: boolean): string {
  if (isRunning) return style.boldGreen('● 运行中')
  switch (status) {
    case 1:
      return style.green('游玩中')
    case 2:
      return style.cyan('部分完成')
    case 3:
      return style.cyan('已完成')
    case 4:
      return style.magenta('多周目')
    case 5:
      return style.yellow('搁置中')
    default:
      return style.dim('未开始')
  }
}

export const DEFAULT_PAGE = 1
export const DEFAULT_PAGE_SIZE = 20

const POSITIVE_INT_PATTERN = /^[1-9]\d*$/

export function parsePositiveInt(raw: string | undefined, label: string): number | null {
  if (raw === undefined) return null
  const trimmed = raw.trim()
  if (!POSITIVE_INT_PATTERN.test(trimmed)) {
    throw new Error(`${label}必须是大于 0 的整数，收到: ${raw}`)
  }
  return Number(trimmed)
}

export function resolvePagination(params: {
  positionalPage?: string
  positionalSize?: string
  optionPage?: string
  optionSize?: string
}): { page: number; pageSize: number } {
  const page =
    parsePositiveInt(params.optionPage, '页码') ??
    parsePositiveInt(params.positionalPage, '页码') ??
    DEFAULT_PAGE
  const pageSize =
    parsePositiveInt(params.optionSize, '每页条数') ??
    parsePositiveInt(params.positionalSize, '每页条数') ??
    DEFAULT_PAGE_SIZE
  return { page, pageSize }
}

/**
 * 从变长参数中提取末尾的可选位置分页参数 `[page] [size]`。
 * 保证至少保留 1 个参数作为主关键词 / 收藏夹名。
 */
export function extractTrailingPagination(
  tokens: string[],
  opts: { page?: string; size?: string },
): { query: string; page: number; pageSize: number } {
  const parts = [...tokens]
  let positionalPage: string | undefined
  let positionalSize: string | undefined

  if (!opts.page && !opts.size) {
    if (
      parts.length >= 3 &&
      POSITIVE_INT_PATTERN.test(parts[parts.length - 1]) &&
      POSITIVE_INT_PATTERN.test(parts[parts.length - 2])
    ) {
      positionalSize = parts.pop()
      positionalPage = parts.pop()
    } else if (parts.length >= 2 && POSITIVE_INT_PATTERN.test(parts[parts.length - 1])) {
      positionalPage = parts.pop()
    }
  }

  const { page, pageSize } = resolvePagination({
    positionalPage,
    positionalSize,
    optionPage: opts.page,
    optionSize: opts.size,
  })

  return {
    query: parts.join(' ').trim(),
    page,
    pageSize,
  }
}
