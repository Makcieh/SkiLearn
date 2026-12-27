import { readdir, readFile, writeFile } from 'node:fs/promises'
import { relative, join } from 'node:path'
import { createHash } from 'node:crypto'

// Derive the offline asset list from the output of this specific Vite build.
const paths = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile() && entry.name !== 'sw.js')
  .map(entry => '/' + relative('dist', join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
  .sort()
const source = await readFile('src/worker.js', 'utf8')
const hash = createHash('sha256').update(source)
for (const path of paths) hash.update(path).update(await readFile('dist' + path))
// Pages redirects /index.html to /. Cache the canonical navigation response directly.
const shell = paths.map(path => path === '/index.html' ? '/' : path)
const version = hash.digest('hex').slice(0, 16)
await writeFile('dist/sw.js', `const CACHE = 'skilearn-${version}'\nconst SHELL = ${JSON.stringify(shell)}\n${source}`)
