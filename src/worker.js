// CACHE and SHELL are generated after Vite fingerprints the production files.
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL.map(path =>
    new Request(path, { cache: 'reload' })))))
})

// Wait for existing tabs to close before removing the shell they depend on.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(name => name.startsWith('skilearn-') && name !== CACHE)
      .map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  const path = url.pathname === '/index.html' ? '/' : url.pathname
  if (!SHELL.includes(path)) return
  event.respondWith(caches.open(CACHE).then(async cache =>
    (await cache.match(path)) ?? fetch(request)))
})
