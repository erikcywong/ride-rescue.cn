#!/usr/bin/env node
/**
 * Copy the latest single-file web core into every native shell and publish root-level PWA files.
 * Run after `npm run build`:  node scripts/sync-native.mjs
 */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, copyFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
if (!existsSync(path.join(DIST, 'index.html'))) {
  console.error('dist/index.html 不存在，请先执行 npm run build。')
  process.exit(1)
}

function replaceDir(source, target) {
  rmSync(target, { recursive: true, force: true })
  mkdirSync(target, { recursive: true })
  cpSync(source, target, { recursive: true })
  console.log(`synced  ${path.relative(ROOT, source)} -> ${path.relative(ROOT, target)}`)
}

function copyEntry(name) {
  cpSync(path.join(DIST, name), path.join(ROOT, name), { recursive: true })
}

// Root directory: keeps the directly-open single HTML, manifest and icons consistent.
copyFileSync(path.join(DIST, 'index.html'), path.join(ROOT, '秒到修-可交互原型.html'))
for (const entry of readdirSync(DIST)) {
  if (entry === 'index.html') continue
  const full = path.join(DIST, entry)
  if (statSync(full).isDirectory()) replaceDir(full, path.join(ROOT, entry))
  else copyEntry(entry)
}
console.log('published root PWA assets and 秒到修-可交互原型.html')

const targets = [
  ['ios', path.join(ROOT, 'ios/App/App/public')],
  ['android', path.join(ROOT, 'android/app/src/main/assets/public')],
  ['harmony', path.join(ROOT, 'harmony/entry/src/main/resources/rawfile')],
]

for (const [name, target] of targets) {
  if (!existsSync(path.dirname(target))) {
    console.log(`skip    ${name}: native project not generated yet`)
    continue
  }
  replaceDir(DIST, target)
}

// Keep generated platform icons/splash in sync with the design assets.
console.log('done')
