// Tests for the site tools: copy the real site, break one thing and expect the matching problem.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { copySite } from './build-site.mjs'
import { checkSite } from './check-site.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const folders = []
after(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })))

const freshSite = () => {
  const folder = mkdtempSync(join(tmpdir(), 'doji-site-'))
  folders.push(folder)
  copySite(root, folder)
  return folder
}

// Fails if the text to break is not there, so a test cannot pass by accident.
const edit = (site, file, find, replacement) => {
  const path = join(site, file)
  const text = readFileSync(path, 'utf8')
  assert.ok(text.includes(find), `${file} does not contain ${find}`)
  writeFileSync(path, text.replace(find, () => replacement))
}

const expectProblem = (site, file, pattern) => {
  const problems = checkSite(site)
  assert.ok(
    problems.some((problem) => problem.startsWith(`${file}: `) && pattern.test(problem)),
    `no problem in ${file} matching ${pattern}, got:\n${problems.join('\n') || '(none)'}`,
  )
}

const broken = (name, file, find, replacement, pattern, reportedIn = file) =>
  test(name, () => {
    const site = freshSite()
    edit(site, file, find, replacement)
    expectProblem(site, reportedIn, pattern)
  })

const page = 'primeros-pasos.html'
const url = 'https://dojicharts.github.io'

test('the site as it is has no problems', () => {
  assert.deepEqual(checkSite(freshSite()), [])
})

broken('a broken link', page, '<a href="/privacidad">política', '<a href="/privacidaad">política', /broken link \/privacidaad/)
broken('a broken anchor in another page', 'index.html', 'href="/primeros-pasos#ia"', 'href="/primeros-pasos#iax"', /broken anchor \/primeros-pasos#iax/)
broken('a broken anchor in the same page', page, 'href="#arrancar"', 'href="#arrancarx"', /broken anchor #arrancarx/)

test('an encoded anchor in the same page', () => {
  const site = freshSite()
  edit(site, page, 'href="#arrancar"', 'href="#%61rrancar"')
  assert.deepEqual(checkSite(site), [])
})

test('an encoded anchor in another page after a query', () => {
  const site = freshSite()
  edit(site, 'index.html', 'href="/primeros-pasos#ia"', 'href="/primeros-pasos?x=1#%69a"')
  assert.deepEqual(checkSite(site), [])
})

for (const [anchor, id] of [
  ['caf%C3%A9+uno', 'café+uno'],
  ['%61bc#x', 'abc#x'],
  ['%61bc', '%61bc'],
  ['mal%ZZ', 'mal%ZZ'],
]) {
  test(`#${anchor} matches the id "${id}"`, () => {
    const site = freshSite()
    edit(site, page, 'href="#arrancar"', `href="#${anchor}"`)
    edit(site, page, '</body>', `<div id="${id}"></div></body>`)
    assert.deepEqual(checkSite(site), [])
  })
}

for (const anchor of ['#%2561rrancar', '#%61rrancar#x', '#mal%ZZ', '#%C3%28']) {
  test(`a broken anchor is reported as written: ${anchor}`, () => {
    const site = freshSite()
    edit(site, page, 'href="#arrancar"', `href="${anchor}"`)
    assert.deepEqual(checkSite(site), [`${page}: broken anchor ${anchor}`])
  })
}

test('a broken encoded anchor in another page keeps the query and fragment', () => {
  const site = freshSite()
  edit(site, 'index.html', 'href="/primeros-pasos#ia"', 'href="/primeros-pasos?x=1#%69ax"')
  assert.deepEqual(checkSite(site), ['index.html: broken anchor /primeros-pasos?x=1#%69ax'])
})

broken('a link ending in .html', page, '<a href="/privacidad">política', '<a href="/privacidad.html">política', /\.html/)
broken('a relative link', page, '<a href="/privacidad">política', '<a href="privacidad">política', /relative link privacidad/)
broken('a broken link written with the site’s own domain', page, `content="${url}/assets/og.png"`, `content="${url}/assets/nope.png"`, /broken link .*nope\.png/)
broken(
  'an anchor on the home page written without the slash',
  page,
  '<a href="/privacidad">política',
  `<a href="${url}#arrancar">política`,
  /broken anchor .*#arrancar/,
)
broken('a broken image in a srcset', 'index.html', 'srcset="/assets/shots/doji-dark.webp"', 'srcset="/assets/shots/nope.webp"', /broken link \/assets\/shots\/nope\.webp/)
broken('a broken CSS url()', 'assets/site.css', 'url(/assets/fonts/archivo-latin.woff2)', 'url(/assets/fonts/nope.woff2)', /broken link \/assets\/fonts\/nope\.woff2/)

// Browsers accept most of these, so the link inside would go unchecked unless the tag itself is reported.
for (const [name, tag] of [
  ['no space between attributes', '<a class="x"href="/nope">'],
  ['a stray quote', '<a href="/nope"">'],
  ['a missing closing quote', '<a href="/nope>'],
  ['a stray <', '<a href="/nope" <>'],
]) {
  broken(`a tag with ${name}`, page, '<a href="/privacidad">política', `${tag}política`, new RegExp(`tag that cannot be read: ${tag}`))
}

broken('a page without a title', page, '<title>Primeros pasos con doji</title>', '', /missing title/)
broken('a page without a description', page, '<meta name="description"', '<meta name="descripcion"', /missing description/)
broken('a page without a canonical', page, '<link rel="canonical"', '<link rel="nothing"', /missing canonical/)
broken('a page without an hreflang', page, '<link rel="alternate" hreflang="en"', '<link rel="nothing" hreflang="en"', /hreflang/)
broken('a wrong canonical', page, `rel="canonical" href="${url}/primeros-pasos"`, `rel="canonical" href="${url}/privacidad"`, /canonical must be/)
broken('a wrong og:url', page, `property="og:url" content="${url}/primeros-pasos"`, `property="og:url" content="${url}/"`, /og:url/)
broken('a wrong language', 'en/privacy.html', '<html lang="en">', '<html lang="es">', /<html lang> must be "en"/)
broken('a title used twice', page, '<title>Primeros pasos con doji</title>', '<title>Política de privacidad de doji</title>', /same title/)
broken(
  'alternates that do not point back',
  page,
  `hreflang="en" href="${url}/en/getting-started"`,
  `hreflang="en" href="${url}/en/privacy"`,
  /does not declare the same alternates/,
)

broken(
  'a page missing from the sitemap',
  'sitemap.xml',
  `<loc>${url}/primeros-pasos</loc>`,
  `<loc>${url}/primeros-pasos-old</loc>`,
  /missing .*\/primeros-pasos$/,
)
broken(
  'a sitemap address without a page',
  'sitemap.xml',
  '</urlset>',
  `<url><loc>${url}/nope</loc><lastmod>2026-11-29</lastmod></url>\n</urlset>`,
  /\/nope is not a page/,
)
broken('a sitemap entry without a date', 'sitemap.xml', '<lastmod>', '<lastmodx>', /lastmod/)
for (const [date, valid] of [
  ['2026-02-29', false],
  ['2026-04-31', false],
  ['2026-13-01', false],
  ['2026-2-01', false],
  ['2024-02-29', true],
]) {
  test(`sitemap lastmod ${date} is ${valid ? 'valid' : 'invalid'}`, () => {
    const site = freshSite()
    const sitemap = readFileSync(join(site, 'sitemap.xml'), 'utf8')
    const rootEntry = sitemap.match(/<url>[\s\S]*?<\/url>/g)?.find((entry) => entry.includes(`<loc>${url}/</loc>`))
    assert.ok(rootEntry)
    const lastmod = /<lastmod>[^<]*<\/lastmod>/
    assert.match(rootEntry, lastmod)
    edit(site, 'sitemap.xml', rootEntry, rootEntry.replace(lastmod, `<lastmod>${date}</lastmod>`))
    if (valid) assert.deepEqual(checkSite(site), [])
    else assert.deepEqual(checkSite(site), [`sitemap.xml: ${url}/ needs a lastmod date`])
  })
}
broken('a sitemap entry whose alternates differ', 'sitemap.xml', `hreflang="en" href="${url}/en/"/>`, `hreflang="en" href="${url}/en/privacy"/>`, /alternates/)
broken('a robots.txt without the sitemap', 'robots.txt', 'Sitemap:', 'Map:', /sitemap/i)

broken('a repeated id', page, 'id="lista"', 'id="alerta"', /repeated id "alerta"/)
broken('a script from elsewhere', page, '</head>', '<script src="https://example.com/x.js"></script>\n</head>', /loads from elsewhere: https:\/\/example\.com\/x\.js/)
broken('a font from elsewhere in the CSS', 'assets/site.css', 'url(/assets/fonts/archivo-latin.woff2)', 'url(//example.com/a.woff2)', /loads from elsewhere/)
broken('a stylesheet imported from elsewhere', 'assets/site.css', '@font-face', '@import "https://example.com/a.css";\n@font-face', /loads from elsewhere/)
broken(
  'a different footer link',
  page,
  '<a href="/privacidad">Política de privacidad</a>',
  '<a href="/privacidad">Privacidad</a>',
  /footer links differ/,
)
broken('a different header link', 'en/privacy.html', '>Code on GitHub</a>', '>Code</a>', /header links differ/)
broken('an extra noindex page', page, '<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex">', /noindex/)

test('a fixed address removed', () => {
  const site = freshSite()
  rmSync(join(site, 'privacidad.html'))
  expectProblem(site, 'privacidad.html', /\/privacidad must exist/)
})

test('a Search Console file needs no title or sitemap entry', () => {
  const site = freshSite()
  writeFileSync(join(site, 'google123.html'), 'google-site-verification: google123.html')
  assert.deepEqual(checkSite(site), [])
})

test('the command fails on problems and says how much it checked when there are none', () => {
  const site = freshSite()
  const run = () => spawnSync(process.execPath, [join(root, 'tools/check-site.mjs'), site], { encoding: 'utf8' })
  const good = run()
  assert.equal(good.status, 0, good.stdout + good.stderr)
  assert.match(good.stdout, /^OK: \d+ pages, \d+ links$/m)
  edit(site, page, 'id="lista"', 'id="alerta"')
  const bad = run()
  assert.equal(bad.status, 1)
  assert.match(bad.stderr, /primeros-pasos\.html: repeated id "alerta"/)
})

test('the copy holds the site and nothing else', () => {
  const site = freshSite()
  const names = readdirSync(site, { recursive: true }).map(String)
  for (const name of ['README.md', 'tools', '.github', '.gitignore', '.nojekyll', '_site']) {
    assert.ok(!existsSync(join(site, name)), `${name} must not be published`)
  }
  assert.deepEqual(names.filter((name) => name.split('/').some((part) => part.startsWith('.'))), [])
  for (const name of readdirSync(root).filter((name) => name.endsWith('.html'))) {
    assert.ok(existsSync(join(site, name)), `${name} is missing from the copy`)
  }
})
