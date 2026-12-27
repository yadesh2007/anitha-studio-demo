import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { metadataTags, notFoundMetadata, pageMetadata, type PageMetadata } from './src/config/metadata.ts'
import { heroPhotos } from './src/config/galleries.ts'
import { businessSchema } from './src/config/studio.ts'

const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

function routeMetadata(origin: string, base: string): Plugin {
  const render = (html: string, data: PageMetadata, path: string) => {
    const tags = metadataTags(data, path, origin).map(({ key, value, property }) =>
      `<meta data-route-meta ${property ? 'property' : 'name'}="${key}" content="${escape(value)}">`)
    const hero = heroPhotos[0]
    if (path === '/' && hero?.avif) {
      const image = (path: string) => base + path.replace(/^\//, '')
      const images = hero.smallAvif ? `${image(hero.smallAvif)} 480w, ${image(hero.avif)} ${hero.width}w` : image(hero.avif)
      tags.push(`<link rel="preload" as="image" type="image/avif" imagesrcset="${escape(images)}" imagesizes="100vw">`)
    }
    if (origin && !data.noindex) tags.push(`<link data-route-meta rel="canonical" href="${escape(origin + path)}">`)
    const json = JSON.stringify(businessSchema).replaceAll('<', '\\u003c')
    return html.replace('<!-- page-metadata -->', [
      `<title>${escape(data.title)}</title>`, ...tags, `<script type="application/ld+json">${json}</script>`,
    ].join('\n    '))
  }

  return {
    name: 'anitha-route-metadata',
    transformIndexHtml: {
      order: 'post',
      handler(html, context) {
        if (context.bundle) return html
        const path = (context.originalUrl ?? '/').split(/[?#]/)[0]!.replace(/\/+$/, '') || '/'
        return render(html, pageMetadata[path] ?? notFoundMetadata, path)
      },
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const index = bundle['index.html']
        if (!index || index.type !== 'asset' || typeof index.source !== 'string') return
        const template = index.source
        index.source = render(template, pageMetadata['/']!, '/')
        for (const [path, data] of Object.entries(pageMetadata)) {
          if (path === '/') continue
          this.emitFile({ type: 'asset', fileName: `${path.slice(1)}/index.html`, source: render(template, data, path) })
        }
        this.emitFile({ type: 'asset', fileName: '404.html', source: render(template, notFoundMetadata, '/404') })
      },
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const base = env.VITE_BASE_PATH || '/'
  const site = env.VITE_SITE_URL || ''
  return { base, plugins: [react(), tailwindcss(), routeMetadata(site.replace(/\/$/, ''), base)] }
})

