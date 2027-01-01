// Checks the website before it is published: links and anchors, the <head> of every page, the sitemap,
// the header and footer copied into every page, and that nothing loads from other sites.
// Usage: node tools/check-site.mjs [folder]   (default: _site)
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ORIGIN = 'https://dojicharts.github.io'
// Addresses other services point at, or that browsers ask for: they must keep answering.
const FIXED = [
  '/',
  '/privacidad',
  '/primeros-pasos',
  '/en/',
  '/en/privacy',
  '/en/getting-started',
  '/es/',
  '/404',
  '/robots.txt',
  '/sitemap.xml',
  '/favicon.svg',
  '/apple-touch-icon.png',
]
// Not for search engines, so they have no canonical, alternates or sitemap entry.
const HIDDEN = ['404.html', 'es/index.html']
// The file Search Console asks for to prove the site is ours.
const VERIFICATION = /^google[^/]*\.html$/
const LANGUAGES = ['es', 'en', 'x-default']
const LOADED_RELS = ['stylesheet', 'preload', 'icon', 'apple-touch-icon', 'preconnect', 'dns-prefetch', 'modulepreload']

const files = (folder, base = folder) =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name)
    return entry.isDirectory() ? files(path, base) : [relative(base, path).split(sep).join('/')]
  })

const addressOf = (file) => `/${file.replace(/\.html$/, '').replace(/(^|\/)index$/, '$1')}`

const decode = (text) =>
  text.replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[name])

const TAG = /<([a-zA-Z][\w:-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/g
const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g

const tagsOf = (html) =>
  [...html.matchAll(TAG)].map(([, name, attributes]) => ({
    name: name.toLowerCase(),
    attributes: Object.fromEntries(
      [...attributes.matchAll(ATTRIBUTE)].map(([, key, double, single, bare]) => [key.toLowerCase(), decode(double ?? single ?? bare ?? '')]),
    ),
  }))

const cssUrls = (css) =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^"')\s]+))\s*\)|@import\s+(?:"([^"]*)"|'([^']*)')/g)].map(
    (match) => match.slice(1).find((group) => group !== undefined),
  )

// The links of a block, as written on screen, without the language link, which differs from page to page.
const linksIn = (html, className) => {
  const block = html.match(new RegExp(`<nav class="${className}"[^>]*>([\\s\\S]*?)</nav>`))?.[1] ?? ''
  return [...block.matchAll(/<a\s([^>]*)>([\s\S]*?)<\/a>/g)]
    .filter(([, attributes]) => !/class="lang"/.test(attributes))
    .map(([, attributes, text]) => `${attributes.match(/href="([^"]*)"/)?.[1]} ${text.trim()}`)
    .join('\n')
}

const readPage = (folder, file) => {
  const source = readFileSync(join(folder, file), 'utf8').replace(/<!--[\s\S]*?-->/g, '')
  const styles = [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((match) => match[1])
  const html = source.replace(/(<(script|style)\b[^>]*>)[\s\S]*?(<\/\2>)/gi, '$1$3')
  const tags = tagsOf(html)
  const find = (name, key, value) => tags.filter((tag) => tag.name === name && tag.attributes[key] === value).map((tag) => tag.attributes)
  return {
    file,
    address: addressOf(file),
    language: file.startsWith('en/') ? 'en' : 'es',
    tags,
    // A tag that TAG cannot read would go unchecked, whatever the browser makes of it.
    unreadable: [...html.replace(TAG, ' ').matchAll(/<[a-zA-Z][^\n]{0,40}/g)].map(([text]) => text),
    css: [...styles, ...tags.map((tag) => tag.attributes.style).filter(Boolean)],
    ids: tags.map((tag) => tag.attributes.id).filter((id) => id !== undefined),
    lang: tags.find((tag) => tag.name === 'html')?.attributes.lang,
    title: html.match(/<title>([\s\S]*?)<\/title>/)?.[1].trim(),
    description: find('meta', 'name', 'description')[0]?.content?.trim(),
    canonical: find('link', 'rel', 'canonical')[0]?.href,
    ogUrl: find('meta', 'property', 'og:url')[0]?.content,
    noindex: find('meta', 'name', 'robots').some((meta) => /noindex/i.test(meta.content)),
    alternates: find('link', 'rel', 'alternate')
      .map((link) => `${link.hreflang} ${link.href}`)
      .sort(),
    header: linksIn(html, 'site-nav'),
    footer: linksIn(html, 'footer-links'),
  }
}

// null for an address on another site; the path (with any ? and #) for one of ours.
const internalPart = (url) => {
  const rest = url.startsWith(ORIGIN) ? url.slice(ORIGIN.length) : null
  // Our own domain with nothing, or only ? or #, after it is the home page.
  if (rest !== null && /^($|[/?#])/.test(rest)) return rest.startsWith('/') ? rest : `/${rest}`
  if (url.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(url)) return null
  return url
}

const matchesAnchor = (ids, anchor) => {
  if (!ids) return false
  if (ids.includes(anchor)) return true
  if (!anchor.includes('%')) return false
  let decoded
  try {
    decoded = decodeURIComponent(anchor)
  } catch (error) {
    if (error instanceof URIError) return false
    throw error
  }
  return ids.includes(decoded)
}

const isLastmodDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return false
  // Date can roll an impossible day into the next month.
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

const inspect = (folder) => {
  const problems = []
  const report = (file, what) => problems.push(`${file}: ${what}`)
  const all = files(folder)
  const pages = all.filter((file) => file.endsWith('.html')).map((file) => readPage(folder, file))
  const byAddress = new Map(pages.map((page) => [page.address, page]))
  const listed = pages.filter((page) => !HIDDEN.includes(page.file) && !VERIFICATION.test(page.file))
  let links = 0

  const resolve = (file, url, from) => {
    const internal = internalPart(url)
    if (internal === null) return
    links += 1
    if (!internal.startsWith('/') && !internal.startsWith('#')) return report(file, `relative link ${url}: start it with /`)
    const hash = internal.indexOf('#')
    const path = (hash === -1 ? internal : internal.slice(0, hash)).split('?')[0]
    const anchor = hash === -1 ? '' : internal.slice(hash + 1)
    if (path.endsWith('.html')) return report(file, `link ending in .html: ${url}`)
    const target = path === '' ? from : byAddress.get(path)
    const isFile = !target && all.includes(path.slice(1))
    if (!target && !isFile) return report(file, `broken link ${url}`)
    if (anchor && !matchesAnchor(target?.ids, anchor)) report(file, `broken anchor ${url}`)
  }

  // Anything the browser fetches by itself must come from this site.
  const load = (file, url) => {
    if (internalPart(url) === null && !url.startsWith('data:')) report(file, `loads from elsewhere: ${url}`)
  }

  for (const page of pages) {
    const { file } = page
    for (const text of page.unreadable) report(file, `tag that cannot be read: ${text}`)
    for (const { name, attributes } of page.tags) {
      const sources = (attributes.srcset ?? '').split(',').map((item) => item.trim().split(/\s+/)[0])
      const loaded = [attributes.src, ...sources.filter(Boolean)].filter((url) => url !== undefined)
      const isLoadedLink = name === 'link' && (attributes.rel ?? '').split(/\s+/).some((rel) => LOADED_RELS.includes(rel))
      if (isLoadedLink && attributes.href !== undefined) load(file, attributes.href)
      loaded.forEach((url) => load(file, url))
      const own = attributes.content?.startsWith(ORIGIN) ? [attributes.content] : []
      for (const url of [attributes.href, ...loaded, ...own]) if (url !== undefined) resolve(file, url, page)
    }
    for (const url of page.css.flatMap(cssUrls)) {
      load(file, url)
      resolve(file, url, page)
    }
    for (const id of new Set(page.ids.filter((id, index) => page.ids.indexOf(id) !== index))) report(file, `repeated id "${id}"`)
  }

  for (const file of all.filter((file) => file.endsWith('.css'))) {
    for (const url of cssUrls(readFileSync(join(folder, file), 'utf8'))) {
      load(file, url)
      resolve(file, url, null)
    }
  }

  for (const page of pages) {
    if (HIDDEN.includes(page.file) && !page.noindex) report(page.file, 'must be noindex')
  }

  for (const page of listed) {
    const { file } = page
    const url = ORIGIN + page.address
    if (page.noindex) report(file, `only ${HIDDEN.join(' and ')} may be noindex`)
    if (!page.title) report(file, 'missing title')
    if (!page.description) report(file, 'missing description')
    for (const [name, value] of [['title', page.title], ['description', page.description]]) {
      const twin = value && listed.find((other) => other !== page && other[name] === value)
      if (twin) report(file, `same ${name} as ${twin.file}`)
    }
    if (page.lang !== page.language) report(file, `<html lang> must be "${page.language}"`)
    if (!page.canonical) report(file, 'missing canonical')
    else if (page.canonical !== url) report(file, `canonical must be ${url}`)
    if (page.ogUrl !== url) report(file, `og:url must be ${url}`)

    const alternates = new Map(page.alternates.map((line) => line.split(' ')))
    if (page.alternates.length !== LANGUAGES.length || !LANGUAGES.every((language) => alternates.get(language))) {
      report(file, `needs exactly one hreflang for each of ${LANGUAGES.join(', ')}`)
      continue
    }
    if (alternates.get('x-default') !== alternates.get('es')) report(file, 'hreflang x-default must be the Spanish page')
    if (alternates.get(page.language) !== url) report(file, `hreflang ${page.language} must be the page itself`)
    for (const href of new Set(alternates.values())) {
      const other = listed.find((candidate) => ORIGIN + candidate.address === href)
      if (!other) report(file, `hreflang points to ${href}, which is not a page`)
      else if (other.alternates.join() !== page.alternates.join()) report(file, `${other.file} does not declare the same alternates`)
    }
  }

  const sitemap = all.includes('sitemap.xml') ? readFileSync(join(folder, 'sitemap.xml'), 'utf8').replace(/<!--[\s\S]*?-->/g, '') : ''
  const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, block]) => ({
    loc: decode(block.match(/<loc>([\s\S]*?)<\/loc>/)?.[1].trim() ?? ''),
    lastmod: block.match(/<lastmod>([\s\S]*?)<\/lastmod>/)?.[1].trim(),
    alternates: tagsOf(block)
      .filter((tag) => tag.name === 'xhtml:link')
      .map((tag) => `${tag.attributes.hreflang} ${tag.attributes.href}`)
      .sort(),
  }))
  for (const page of listed) {
    if (!entries.some((entry) => entry.loc === ORIGIN + page.address)) report('sitemap.xml', `missing ${ORIGIN + page.address}`)
  }
  for (const entry of entries) {
    const page = listed.find((candidate) => ORIGIN + candidate.address === entry.loc)
    if (!page) report('sitemap.xml', `${entry.loc} is not a page`)
    if (entries.find((other) => other.loc === entry.loc) !== entry) report('sitemap.xml', `${entry.loc} is listed twice`)
    if (!isLastmodDate(entry.lastmod)) report('sitemap.xml', `${entry.loc} needs a lastmod date`)
    if (page && entry.alternates.join() !== page.alternates.join()) report('sitemap.xml', `${entry.loc} has other alternates than the page`)
  }
  const robots = all.includes('robots.txt') ? readFileSync(join(folder, 'robots.txt'), 'utf8') : ''
  if (!robots.split(/\r?\n/).includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) report('robots.txt', 'must name the sitemap')

  for (const address of FIXED) {
    const exists = address.includes('.') ? existsSync(join(folder, address)) && statSync(join(folder, address)).isFile() : byAddress.has(address)
    const file = address.includes('.') ? address.slice(1) : `${address.slice(1)}${address.endsWith('/') ? 'index' : ''}.html`
    if (!exists) report(file, `${address} must exist`)
  }

  // The header and footer are written by hand in every page: they must stay the same within a language.
  for (const [part, name] of [['header', 'header links'], ['footer', 'footer links']]) {
    for (const language of ['es', 'en']) {
      const group = listed.filter((page) => page.language === language)
      const count = (value) => group.filter((page) => page[part] === value).length
      const usual = group.map((page) => page[part]).sort((a, b) => count(b) - count(a))[0]
      for (const page of group) {
        if (!page[part] || page[part] !== usual) report(page.file, `${name} differ from the other pages in ${language}`)
      }
    }
  }

  return { problems, pages: pages.length, links }
}

export const checkSite = (folder) => inspect(folder).problems

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const folder = process.argv[2] ?? fileURLToPath(new URL('../_site', import.meta.url))
  const { problems, pages, links } = inspect(folder)
  if (problems.length) {
    console.error(problems.join('\n'))
    console.error(`${problems.length} ${problems.length === 1 ? 'problem' : 'problems'}`)
    process.exit(1)
  }
  console.log(`OK: ${pages} pages, ${links} links`)
}
