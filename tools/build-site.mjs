// Copies the files that make up the website into _site, the folder GitHub Actions publishes.
// Nothing is compiled. Usage: node tools/build-site.mjs
import { cpSync, existsSync, mkdirSync, readdirSync, realpathSync, rmSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// What is published, besides every page in the root. Add any new top-level folder or file here.
const ENTRIES = ['assets', 'en', 'es', 'guia', 'favicon.svg', 'apple-touch-icon.png', 'robots.txt', 'sitemap.xml']

export const copySite = (from, to) => {
  const pages = readdirSync(from).filter((name) => name.endsWith('.html') && !name.startsWith('.'))
  const entries = [...pages, ...ENTRIES]
  const missing = entries.filter((entry) => !existsSync(join(from, entry)))
  if (missing.length) throw new Error(`Missing from the site: ${missing.join(', ')}`)
  mkdirSync(to, { recursive: true })
  for (const entry of entries) {
    cpSync(join(from, entry), join(to, entry), { recursive: true, filter: (source) => !basename(source).startsWith('.') })
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const site = join(root, '_site')
  rmSync(site, { recursive: true, force: true })
  copySite(root, site)
  console.log('Copied the site into _site')
}
