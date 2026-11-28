import { sql } from 'drizzle-orm'

import { db } from '@/lib/drizzle'

let schemaReady: Promise<void> | null = null

/** 确保 scanner.downloadCharacters 列存在 */
export function ensureScannerSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const columns = await db.all<{ name?: unknown }>(sql`PRAGMA table_info('scanner')`)
      const names = new Set(columns.map((column) => String(column.name ?? '')))

      if (!names.has('downloadCharacters')) {
        await db.run(
          sql`ALTER TABLE \`scanner\` ADD COLUMN \`downloadCharacters\` integer DEFAULT 0`,
        )
      }
    })().catch((error) => {
      schemaReady = null
      throw error
    })
  }

  return schemaReady
}
