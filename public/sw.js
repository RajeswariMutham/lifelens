// LifeLens Service Worker
// Strategy:
//   - API routes (/api/*): network-only — never cache Oura/journal/AI data
//   - Next.js static assets (/_next/static/*): cache-first (content-hashed, safe)
//   - Public assets (/icons/*, /fonts/*): cache-first
//   - Navigation (HTML pages): network-first, fall back to /offline

const CACHE = 'lifelens-shell-v1';

// Pre-cache only the offline page so we always have a fallback.
// Do NOT pre-cache /dashboard or other pages — they require auth/data.
const PRECACHE = ['/offline'];

// These paths must never be cached — they contain personal health data.
function isApiRoute(url) {
  return url.pathname.startsWith('/api/');
}

// Content-hashed Next.js compiled assets — safe to cache indefinitely.
function isStaticAsset(url) {
  return (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.startsWith('/fonts/') ||
    /\.(png|jpg|jpeg|svg|ico|woff2?|ttf|otf)$/.test(url.pathname)
  );
}

// ── Install ──────────────────────────────────────────────────────────────────

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => {
        console.log('[SW] Installed — offline page cached');
        return self.skipWaiting();
      })
      .catch((err) => console.warn('[SW] Pre-cache failed (non-fatal):', err))
  );
});

// ── Activate ─────────────────────────────────────────────────────────────────

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => {
          console.log('[SW] Deleting old cache:', k);
          return caches.delete(k);
        }))
      )
      .then(() => {
        console.log('[SW] Activated');
        return self.clients.claim();
      })
  );
});

// ── Fetch ─────────────────────────────────────────────────────────────────────

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Ignore non-GET and non-http(s) requests
  if (request.method !== 'GET' || !request.url.startsWith('http')) return;

  const url = new URL(request.url);

  // ── 1. API routes — NEVER cache ──────────────────────────────────────────
  // Oura biometrics, journal reflections, and OpenAI responses must not be
  // stored in the browser. Always go to the network; if offline, return a
  // structured error so the UI can show a helpful message.
  if (isApiRoute(url)) {
    event.respondWith(
      fetch(request).catch(() =>
        new Response(
          JSON.stringify({
            success: false,
            message: 'LifeLens is offline. Please reconnect to sync your data.',
          }),
          {
            status: 503,
            headers: {
              'Content-Type': 'application/json',
              'X-SW-Offline': '1',
            },
          }
        )
      )
    );
    return;
  }

  // ── 2. Static assets — cache-first ───────────────────────────────────────
  // /_next/static/ files are content-hashed — stale cache is always valid.
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  // ── 3. Cross-origin requests — network only ───────────────────────────────
  // Google Fonts etc. — don't cache, keep simple.
  if (url.origin !== self.location.origin) return;

  // ── 4. Navigation (HTML) — network-first, offline fallback ───────────────
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cache successful navigation responses for future offline use
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() =>
          // Try the specific page from cache first, then fall back to /offline
          caches.match(request).then(
            (cached) => cached ?? caches.match('/offline')
          )
        )
    );
    return;
  }

  // ── 5. Everything else — network, no cache ────────────────────────────────
  // Default: just pass through. Don't accumulate random stuff in cache.
});
