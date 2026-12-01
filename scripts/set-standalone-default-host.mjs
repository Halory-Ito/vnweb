import { readFile, writeFile } from 'node:fs/promises'

const entry = new URL('../.next/standalone/server.js', import.meta.url)
const nextDefault = "const hostname = process.env.HOSTNAME || '0.0.0.0'"
const loopbackDefault = "const hostname = process.env.HOSTNAME?.trim() || '127.0.0.1'"
const server = await readFile(entry, 'utf8')

if (server.includes(nextDefault)) {
  await writeFile(entry, server.replace(nextDefault, loopbackDefault), 'utf8')
} else if (!server.includes(loopbackDefault)) {
  throw new Error('Unexpected hostname configuration in the generated Next.js server')
}
