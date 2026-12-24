import { sql } from 'drizzle-orm'

import { db } from '@/lib/drizzle'

let schemaReady: Promise<void> | null = null

/** 兼容尚未包含来源引用的 OST 表。 */
export function ensureOstSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const columns = await db.all<{ name?: unknown }>(sql`PRAGMA table_info('game_ost')`)
      const names = new Set(columns.map((column) => String(column.name ?? '')))
      if (!names.has('sourceRef')) {
        await db.run(sql`ALTER TABLE \`game_ost\` ADD COLUMN \`sourceRef\` text DEFAULT ''`)
      }
    })().catch((error) => {
      schemaReady = null
      throw error
    })
  }

  return schemaReady
}
