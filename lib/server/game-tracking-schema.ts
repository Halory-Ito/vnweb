import { sql } from 'drizzle-orm'

import { db } from '@/lib/drizzle'

let schemaReady: Promise<void> | null = null

/** 兼容尚未包含追踪设置或计时检查点的数据库。 */
export function ensureGameTrackingSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const columns = await db.all<{ name?: unknown }>(sql`PRAGMA table_info('game_play')`)
      const names = new Set(columns.map((column) => String(column.name ?? '')))

      if (!names.has('trackingMode')) {
        await db.run(sql`ALTER TABLE \`game_play\` ADD COLUMN \`trackingMode\` text DEFAULT 'file'`)
      }

      if (!names.has('trackingLastSeenAt')) {
        await db.run(
          sql`ALTER TABLE \`game_play\` ADD COLUMN \`trackingLastSeenAt\` text DEFAULT ''`,
        )
      }

      if (!names.has('trackingTarget')) {
        await db.run(sql`ALTER TABLE \`game_play\` ADD COLUMN \`trackingTarget\` text DEFAULT ''`)
      }

      if (!names.has('trackingActiveSeconds')) {
        await db.run(
          sql`ALTER TABLE \`game_play\` ADD COLUMN \`trackingActiveSeconds\` integer DEFAULT 0`,
        )
      }
    })().catch((error) => {
      schemaReady = null
      throw error
    })
  }

  return schemaReady
}
