import { db } from '@/lib/drizzle'

export async function createLocalDatabaseSnapshot(destination: string) {
  await db.$client.execute({ sql: 'VACUUM INTO ?', args: [destination] })
}
