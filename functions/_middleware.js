/**
 * MotoPass — Cloudflare Pages SPA fallback with REAL 404 for unknown routes.
 * The `_redirects` catch-all (`/* /index.html 200`) used to soft-404 every junk
 * URL. Now only known client routes fall back to the app shell.
 */
const SKIP_PREFIXES = ['/assets/', '/api/', '/.well-known/', '/images/', '/website/', '/research/']

// Known client routes (BrowserRouter). Keep in sync with src/App + sitemap.
// Exported as literals so scripts/check-routes.mjs can compare this list with
// the router and the sitemap in both directions instead of trusting a comment.
const ROUTE_PATHS = [
  '/',
  '/programs',
  '/plan',
  '/portfolio',
  '/simulator',
  '/compare',
  '/trust',
  // /proof backs every "unverified" label and is in the sitemap. It was missing
  // from this allowlist, so the middleware answered 404 for a real page.
  '/proof',
  '/btcmap',
  '/vault',
  '/distressed',
  '/blog',
  '/blog/:slug',
  '/verify',
  '/tools',
  '/tools/receipt',
  '/agents',
  '/apply',
  '/thank-you',
  '/apply/thank-you',
  '/register',
  '/dashboard',
  '/profile',
  '/sources',
]

export { ROUTE_PATHS }

const pathToRegex = (path) =>
  new RegExp('^' + path.replace(/\//g, '\\/').replace(/:\w+/g, '[^/]+') + '\\/?$')

const KNOWN_ROUTES = ROUTE_PATHS.map(pathToRegex)

// Real static pages shipped in public/ (Cloudflare Pretty URLs serve the
// extensionless path from the .html file). They are NOT client routes — the
// middleware has to let them through so the asset, not the SPA shell or this
// 404, answers the request. Published 2026-09-16 (family legal pass).
const STATIC_PAGE_ROUTES = [/^\/privacy\/?$/, /^\/terms\/?$/]

function isKnownRoute(pathname) {
  return KNOWN_ROUTES.some((re) => re.test(pathname)) || STATIC_PAGE_ROUTES.some((re) => re.test(pathname))
}

function isPageRequest(pathname) {
  if (SKIP_PREFIXES.some((p) => pathname.startsWith(p))) return false
  if (/\.[a-zA-Z0-9]+$/.test(pathname)) return false
  return true
}

const NOT_FOUND_HTML = `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>404 — Page not found · MotoPass</title>
<style>html,body{margin:0;height:100%;background:#0f0d16;color:#ece7f4;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.wrap{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5rem;text-align:center;padding:2rem}
.code{font-size:5rem;font-weight:800;color:#8b5cf6;line-height:1}h1{font-size:1.4rem;margin:0}
p{color:#a89fb8;margin:0}a{color:#8b5cf6}</style></head><body>
<div class="wrap"><div class="code">404</div><h1>Page not found</h1>
<p>That address doesn't exist on MotoPass.</p>
<p><a href="/">← Back to MotoPass</a></p></div></body></html>`

export async function onRequest(context) {
  const { request } = context
  if (request.method !== 'GET') return context.next()
  const { pathname } = new URL(request.url)

  // Static files / assets / APIs pass through untouched.
  if (!isPageRequest(pathname)) return context.next()

  // Unknown client route → real 404, never the SPA shell.
  if (!isKnownRoute(pathname)) {
    return new Response(NOT_FOUND_HTML, {
      status: 404,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'x-robots-tag': 'noindex',
        'cache-control': 'public, max-age=300'
      }
    })
  }

  // Known route → let _redirects serve the SPA shell (index.html).
  return context.next()
}
