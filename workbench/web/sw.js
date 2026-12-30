// Each deployment has a separate immutable cache. The browser activates the new
// worker after open tabs close so an edit never triggers a forced reload.
const scope = new URL(self.registration.scope);
const prefix = 'mathts-workbench:' + scope.pathname + ':';
const cacheName = prefix + 'BUILD_ID';
const files = ASSET_MAP;
const urls = new Map(Object.keys(files).map((name) => [new URL(name, scope).href, name]));
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      // Integrity checks keep a partial Pages rollout from mixing old and new bundles.
      await cache.addAll(
        Array.from(
          urls,
          ([url, name]) => new Request(url, { cache: 'reload', integrity: files[name] })
        )
      );
    })()
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(prefix) && key !== cacheName)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;
  if (url.pathname === scope.pathname && request.mode === 'navigate') url.pathname += 'index.html';
  url.search = '';
  if (!urls.has(url.href)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const match = await cache.match(url.href);
      return match ?? fetch(request);
    })()
  );
});
