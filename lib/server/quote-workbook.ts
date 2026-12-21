import AdmZip from 'adm-zip'
import ExcelJS from 'exceljs'

export async function readQuoteWorkbook(bytes: ArrayBuffer) {
  const archive = new AdmZip(Buffer.from(bytes))
  if (archive.getEntries().reduce((n, e) => n + e.header.size, 0) > 64 * 1024 * 1024)
    throw new Error('工作簿解压后过大')
  const book = new ExcelJS.Workbook()
  await book.xlsx.load(bytes)
  const sheet = book.getWorksheet('Quotes') ?? book.worksheets[0]
  if (!sheet) throw new Error('找不到工作表')
  const columns = new Map<string, number>()
  sheet.getRow(1).eachCell((cell, col) => columns.set(cell.text.trim(), col))
  if (!columns.has('台词内容') || (!columns.has('游戏名称') && !columns.has('游戏原名')))
    throw new Error('需包含台词内容和游戏名称或游戏原名')
  const rows = []
  for (let index = 2; index <= sheet.rowCount; index++) {
    const row = sheet.findRow(index)
    if (!row?.hasValues) continue
    const cell = (key: string) => {
      const col = columns.get(key)
      return col ? row.getCell(col) : undefined
    }
    const text = (key: string) => cell(key)?.text.trim() ?? ''
    const date = cell('创建时间')?.value
    const createdAt = date instanceof Date ? date : new Date(text('创建时间').replace(' ', 'T'))
    rows.push({
      index,
      name: text('游戏名称'),
      original: text('游戏原名'),
      character: text('出自角色'),
      content: text('台词内容'),
      context: text('台词背景'),
      createdAt: Number.isFinite(createdAt.getTime()) ? createdAt.toISOString() : undefined,
    })
  }
  if (!rows.length) throw new Error('没有摘录')
  return rows
}
