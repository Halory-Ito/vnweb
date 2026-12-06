import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const semverPattern = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/
const cargoWorkspaceVersionPattern = /(\[workspace\.package\][^[]*?^\s*version\s*=\s*")([^"]+)(")/ms

const files = {
  packageJson: path.join(repoRoot, 'package.json'),
  packageLock: path.join(repoRoot, 'package-lock.json'),
  tauriConf: path.join(repoRoot, 'crates', 'vnweb-desktop', 'tauri.conf.json'),
  cargoToml: path.join(repoRoot, 'Cargo.toml'),
}

function readJsonVersion(filePath) {
  const content = fs.readFileSync(filePath, 'utf8')
  const version = JSON.parse(content).version
  if (typeof version !== 'string' || !semverPattern.test(version)) {
    throw new Error(`Invalid version in ${path.relative(repoRoot, filePath)}: ${String(version)}`)
  }
  return version
}

function readCargoWorkspaceVersion(filePath) {
  const content = fs.readFileSync(filePath, 'utf8')
  const match = cargoWorkspaceVersionPattern.exec(content)
  if (!match || !semverPattern.test(match[2])) {
    throw new Error(`Invalid [workspace.package] version in ${path.relative(repoRoot, filePath)}`)
  }
  return match[2]
}

function replaceFirstJsonVersion(filePath, nextVersion) {
  const content = fs.readFileSync(filePath, 'utf8')
  const pattern = /^(\s*"version"\s*:\s*")([^"]+)(")/m
  if (!pattern.test(content)) {
    throw new Error(`Could not find version field in ${path.relative(repoRoot, filePath)}`)
  }
  fs.writeFileSync(filePath, content.replace(pattern, `$1${nextVersion}$3`), 'utf8')
}

function replacePackageLockVersion(filePath, nextVersion) {
  if (!fs.existsSync(filePath)) return
  const content = fs.readFileSync(filePath, 'utf8')
  const rootPattern = /^(\{\r?\n\s*"name"\s*:\s*"[^"]+",\r?\n\s*"version"\s*:\s*")([^"]+)(")/
  const pkgPattern =
    /("packages"\s*:\s*\{\r?\n\s*""\s*:\s*\{\r?\n\s*"name"\s*:\s*"[^"]+",\r?\n\s*"version"\s*:\s*")([^"]+)(")/
  const updated = content
    .replace(rootPattern, `$1${nextVersion}$3`)
    .replace(pkgPattern, `$1${nextVersion}$3`)
  if (updated !== content) {
    fs.writeFileSync(filePath, updated, 'utf8')
  }
}

function replaceCargoWorkspaceVersion(filePath, nextVersion) {
  const content = fs.readFileSync(filePath, 'utf8')
  if (!cargoWorkspaceVersionPattern.test(content)) {
    throw new Error(
      `Could not find [workspace.package] version in ${path.relative(repoRoot, filePath)}`,
    )
  }
  fs.writeFileSync(
    filePath,
    content.replace(cargoWorkspaceVersionPattern, `$1${nextVersion}$3`),
    'utf8',
  )
}

function checkVersions() {
  const versions = {
    'package.json': readJsonVersion(files.packageJson),
    'crates/vnweb-desktop/tauri.conf.json': readJsonVersion(files.tauriConf),
    'Cargo.toml': readCargoWorkspaceVersion(files.cargoToml),
  }
  const unique = new Set(Object.values(versions))
  if (unique.size > 1) {
    const details = Object.entries(versions)
      .map(([file, version]) => `  - ${file}: ${version}`)
      .join('\n')
    console.error(`Version mismatch detected:\n${details}`)
    process.exit(1)
  }
  console.log(`All version files are synchronized at v${versions['package.json']}.`)
}

function syncVersions(rawVersion) {
  const nextVersion = rawVersion.trim().replace(/^v/, '')
  if (!semverPattern.test(nextVersion)) {
    console.error(`Invalid version "${rawVersion}". Expected SemVer like 0.2.9.`)
    process.exit(1)
  }

  replaceFirstJsonVersion(files.packageJson, nextVersion)
  replacePackageLockVersion(files.packageLock, nextVersion)
  replaceFirstJsonVersion(files.tauriConf, nextVersion)
  replaceCargoWorkspaceVersion(files.cargoToml, nextVersion)

  console.log(
    `Synchronized package.json, package-lock.json, crates/vnweb-desktop/tauri.conf.json, and Cargo.toml to v${nextVersion}.`,
  )
}

const arg = process.argv[2]
if (!arg || arg === '--help' || arg === '-h') {
  console.log('Usage: node scripts/sync-version.mjs --check | <version>')
  process.exit(arg ? 0 : 1)
}

if (arg === '--check') {
  checkVersions()
} else {
  syncVersions(arg)
}
