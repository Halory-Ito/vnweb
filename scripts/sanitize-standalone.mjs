import { readdir, realpath, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const standaloneDir = fileURLToPath(new URL('../.next/standalone', import.meta.url))
const runtimeEntries = new Set([
  '.next',
  'cli',
  'data',
  'drizzle',
  'node_modules',
  'package.json',
  'public',
  'server.js',
  'vnweb-portable.bat',
])

async function removeUnlistedEntries(directory, allowedEntries) {
  let entries
  try {
    if (path.relative(directory, await realpath(directory)) !== '') {
      throw new Error(`Unexpected linked build directory: ${directory}`)
    }
    entries = await readdir(directory)
  } catch (error) {
    if (error.code === 'ENOENT' && directory !== standaloneDir) return
    throw error
  }
  await Promise.all(
    entries
      .filter((name) => !allowedEntries.has(name))
      .map((name) => rm(path.join(directory, name), { recursive: true, force: true })),
  )
}

await removeUnlistedEntries(standaloneDir, runtimeEntries)
await removeUnlistedEntries(path.join(standaloneDir, 'data'), new Set(['example']))

const publicDir = path.join(standaloneDir, 'public')
try {
  if (path.relative(publicDir, await realpath(publicDir)) !== '') {
    throw new Error(`Unexpected linked build directory: ${publicDir}`)
  }
  await rm(path.join(publicDir, 'assets'), { recursive: true, force: true })
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
