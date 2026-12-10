/// <reference types="vitest/config" />
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { ROUTES, SITE_NAME, SITE_URL, urlOf, type Meta } from './src/lib/seo.ts'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** title, description, canonical, Open Graph and JSON-LD for one page */
function head(m: Meta): string {
  const url = urlOf(m.path)
  const crumbs = m.path.split('/').filter(Boolean)
  const ld = crumbs.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [{ name: SITE_NAME, path: '' }, ...crumbs.map((_, i) => ({ name: ROUTES.find((r) => r.path === crumbs.slice(0, i + 1).join('/'))!.title.split(/[:|]/)[0].trim(), path: crumbs.slice(0, i + 1).join('/') }))].map((c, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: c.name,
          item: urlOf(c.path),
        })),
      }
    : { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: SITE_URL, description: m.description }
  return `<!--meta-->
    <title>${esc(m.title)}</title>
    <meta name="description" content="${esc(m.description)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${SITE_NAME}" />
    <meta property="og:title" content="${esc(m.title)}" />
    <meta property="og:description" content="${esc(m.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE_URL}intro-poster.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
    <!--/meta-->`
}

/** what a crawler without JavaScript sees; React replaces it on load */
const fallback = (m: Meta) =>
  `<div id="root"><h1>${esc(m.title.split(' | ')[0])}</h1><p>${esc(m.description)}</p><nav>${ROUTES.map((r) => `<a href="/${r.path ? r.path + '/' : ''}">${esc(r.title.split(' | ')[0])}</a>`).join(' ')}</nav></div>`

const page = (html: string, m: Meta) =>
  html.replace(/<!--meta-->[\s\S]*?<!--\/meta-->/, head(m)).replace(/<div id="root">(?:[\s\S]*?<\/nav>)?<\/div>/, fallback(m))

/** One real index.html per route (so each answers 200 with its own tags), plus 404.html, sitemap.xml and robots.txt. */
function seo(): Plugin {
  let out = 'dist'
  let build = false
  return {
    name: 'seo',
    configResolved(c) {
      out = c.build.outDir
      build = c.command === 'build' && !c.mode.startsWith('test')
    },
    transformIndexHtml: (html) => page(html, ROUTES[0]),
    closeBundle() {
      if (!build) return // vitest and the dev server close bundles too
      const html = readFileSync(`${out}/index.html`, 'utf8')
      for (const m of ROUTES.slice(1)) {
        mkdirSync(`${out}/${m.path}`, { recursive: true })
        writeFileSync(`${out}/${m.path}/index.html`, page(html, m))
      }
      // module pages (learn/linux/3/) have no file of their own: GitHub Pages serves this and the app routes it
      writeFileSync(`${out}/404.html`, html.replace('<!--meta-->', '<!--meta-->\n    <meta name="robots" content="noindex" />'))
      const day = new Date().toISOString().slice(0, 10)
      writeFileSync(
        `${out}/sitemap.xml`,
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${ROUTES.map((m) => `  <url><loc>${urlOf(m.path)}</loc><lastmod>${day}</lastmod></url>`).join('\n')}\n</urlset>\n`,
      )
      writeFileSync(`${out}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`)
    },
  }
}

// Served from https://learn.aiyu.co.in/ (GitHub Pages, custom domain). Paths are absolute so /learn/linux/ finds its assets.
export default defineConfig({
  base: '/',
  plugins: [react(), seo()],
  server: { fs: { allow: ['..'] } },
  test: { environment: 'node' },
})
