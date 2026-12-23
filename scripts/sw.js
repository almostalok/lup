self.addEventListener('install', (event) =>
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(files))),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith('luup-shell-') && name !== cacheName) await caches.delete(name)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (url.origin !== location.origin || event.request.method !== 'GET' || !files.includes(url.pathname))
    return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      if (url.pathname === '/') {
        try {
          const res = await fetch(event.request)
          if (res.ok) return res
        } catch {}
      }
      return (await cache.match(url.pathname)) || fetch(event.request)
    })(),
  )
})
