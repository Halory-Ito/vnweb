import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'

import { isLocalGameRequest } from '@/lib/server/game-launch-security'
import { getDataSettingsDir } from '@/lib/server/runtime-paths.mjs'

const id = z.string().regex(/^[1-9][0-9]{0,15}$/)
const ids = z.array(id)
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('load'), legacy: ids.default([]) }),
  z.object({ action: z.literal('add'), id }),
  z.object({ action: z.literal('remove'), id }),
])
let queue = Promise.resolve()
async function update(input: z.infer<typeof schema>) {
  const dir = getDataSettingsDir()
  const file = path.join(dir, 'capture-shortcuts.json')
  let current: string[] = []
  try {
    current = ids.parse(JSON.parse(await readFile(file, 'utf8')))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  const next = new Set(current)
  if (input.action === 'load') for (const value of input.legacy) next.add(value)
  else if (input.action === 'add') next.add(input.id)
  else next.delete(input.id)
  const result = [...next]
  if (result.length !== current.length) {
    await mkdir(dir, { recursive: true })
    const temp = file + '.' + randomUUID() + '.tmp'
    try {
      await writeFile(temp, JSON.stringify(result, null, 2), 'utf8')
      await rename(temp, file)
    } finally {
      await rm(temp, { force: true })
    }
  }
  return result
}
export async function POST(request: Request) {
  if (!isLocalGameRequest(request)) return new Response(null, { status: 403 })
  const input = schema.safeParse(await request.json().catch(() => null))
  if (!input.success) return new Response(null, { status: 400 })
  const task = queue.then(() => update(input.data))
  queue = task.then(
    () => {},
    () => {},
  )
  try {
    return Response.json({ data: await task })
  } catch {
    return new Response(null, { status: 500 })
  }
}
