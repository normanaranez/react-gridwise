import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import mdx from '@mdx-js/rollup'
import rehypeShiki from '@shikijs/rehype'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import rehypeSlug from 'rehype-slug'
import remarkGfm from 'remark-gfm'
import { defineConfig } from 'vite'
import { seoPages } from './scripts/seo-pages.ts'

const lib = (p: string) => fileURLToPath(new URL(`../../packages/datagrid/src/${p}`, import.meta.url))

const libPackage: { version: string; homepage: string } = JSON.parse(
  readFileSync(new URL('../../packages/datagrid/package.json', import.meta.url), 'utf8'),
)
const libVersion = libPackage.version
const siteUrl = libPackage.homepage.replace(/\/?$/, '/')

// The docs consume the library's source directly so edits hot-reload.
export default defineConfig({
  base: process.env.DOCS_BASE ?? '/',
  // Shown in the docs header; always matches the library's package.json.
  define: { __LIB_VERSION__: JSON.stringify(libVersion), __SITE_URL__: JSON.stringify(siteUrl) },
  plugins: [
    {
      enforce: 'pre',
      ...mdx({
        remarkPlugins: [remarkGfm],
        rehypePlugins: [
          rehypeSlug,
          [rehypeShiki, { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: 'light' }],
        ],
        providerImportSource: undefined,
      }),
    },
    react({ include: /\.(mdx|tsx?)$/ }),
    tailwindcss(),
    // Per-route HTML, sitemap and 404 page for the deployed site (the package's homepage).
    seoPages(siteUrl),
  ],
  resolve: {
    alias: [
      { find: /^@gridwise\/react\/headless$/, replacement: lib('headless.ts') },
      { find: /^@gridwise\/react\/react-query$/, replacement: lib('reactQuery.ts') },
      { find: /^@gridwise\/react\/styles\.css$/, replacement: lib('styles.css') },
      { find: /^@gridwise\/react$/, replacement: lib('index.ts') },
    ],
  },
})
