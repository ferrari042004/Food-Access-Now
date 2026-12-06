/*
 * Food Access Now service worker.
 *
 * Lets the installed app open without a connection by keeping a copy of the
 * pages and code it has already loaded. It always tries the network first,
 * so listings and times are fresh whenever the phone is online.
 * Map images and other websites are never stored.
 */
const CACHE = 'food-access-now-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // map tiles, maps links, etc.

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        // Every page of the app is the same file, so fall back to the home page.
        if (req.mode === 'navigate') return (await caches.match('/')) || Response.error();
        return Response.error();
      }),
  );
});
