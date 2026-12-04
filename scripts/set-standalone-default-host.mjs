import { readFile, writeFile } from 'node:fs/promises'

const entry = new URL('../.next/standalone/server.js', import.meta.url)
const nextDefault = "const hostname = process.env.HOSTNAME || '0.0.0.0'"
const prevLoopbackDefault = "const hostname = process.env.HOSTNAME?.trim() || '127.0.0.1'"
const prevLanDefault =
  "const hostname = process.env.VNWEB_HOST?.trim() || process.env.HOSTNAME?.trim() || '0.0.0.0'"
const configurableDefault = "const hostname = process.env.VNWEB_HOST?.trim() || '127.0.0.1'"
const server = await readFile(entry, 'utf8')

if (server.includes(nextDefault)) {
  await writeFile(entry, server.replace(nextDefault, configurableDefault), 'utf8')
} else if (server.includes(prevLoopbackDefault)) {
  await writeFile(entry, server.replace(prevLoopbackDefault, configurableDefault), 'utf8')
} else if (server.includes(prevLanDefault)) {
  await writeFile(entry, server.replace(prevLanDefault, configurableDefault), 'utf8')
} else if (!server.includes(configurableDefault)) {
  throw new Error('Unexpected hostname configuration in the generated Next.js server')
}
