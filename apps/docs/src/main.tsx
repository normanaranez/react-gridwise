import { StrictMode, Suspense, lazy, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import '@gridwise/react/styles.css'
import './index.css'
import { DocLayout } from './components/DocLayout'
import { DocsSettingsProvider } from './components/DocsSettings'
import { mdxComponents } from './components/mdxComponents'
import { allPages } from './nav'

// Each route is also a static file (`features/sorting.html`); a link to that name opens the route.
// Runs before the router is created, because the router reads the URL then.
if (window.location.pathname.endsWith('.html')) {
  const clean = window.location.pathname.replace(/(?:\/index)?\.html$/, '') || '/'
  window.history.replaceState(null, '', clean + window.location.search + window.location.hash)
}

type MdxModule = { default: ComponentType<{ components?: typeof mdxComponents }> }
const pages = import.meta.glob<MdxModule>('./pages/**/*.mdx')

/** Page modules already loaded, rendered without a Suspense fallback. */
const loaded: Record<string, MdxModule> = {}

function pageFor(slug: string) {
  const file = `./pages/${slug || 'index'}.mdx`
  const load = pages[file]
  if (!load) return () => <p>Page not found.</p>
  const Page = lazy(load)
  return () => {
    const ready = loaded[file]
    if (ready) return <ready.default components={mdxComponents} />
    return (
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Page components={mdxComponents} />
      </Suspense>
    )
  }
}

const router = createBrowserRouter(
  [
    {
      path: '/',
      element: <DocLayout />,
      children: [
        ...allPages.map((p) => {
          const Page = pageFor(p.slug)
          return p.slug === '' ? { index: true, element: <Page /> } : { path: p.slug, element: <Page /> }
        }),
        { path: '*', element: <p>Page not found.</p> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
)

const queryClient = new QueryClient()

// Load the first page before rendering: the prerendered HTML in #root stays on
// screen until React replaces it with the same page, never with "Loading…".
const firstFile = `./pages/${window.location.pathname.slice(import.meta.env.BASE_URL.length).replace(/\/$/, '') || 'index'}.mdx`
const firstPage = pages[firstFile]?.()

function mount() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <DocsSettingsProvider>
          <RouterProvider router={router} />
        </DocsSettingsProvider>
      </QueryClientProvider>
    </StrictMode>,
  )
}

if (firstPage) {
  firstPage.then(
    (mod) => {
      loaded[firstFile] = mod
      mount()
    },
    mount,
  )
} else {
  mount()
}
