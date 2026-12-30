// Each deployment has a separate immutable cache. The browser activates the new
// worker after open tabs close so an edit never triggers a forced reload.
const scope = new URL(self.registration.scope);
const prefix = 'mathts-workbench:' + scope.pathname + ':';
const cacheName = prefix + '729b265ef3c44748';
const files = {"mathts-as.wasm":"sha256-2grNR1GfoUzfNxdhw04he0SYZ9krb4QfyKJ1AIdUcW8=","wasm-manifest.json":"sha256-wzYPc4UxdlQ04UGnLOCrH5lr/LQc3ge8b1km8f3K1Dk=","app.css":"sha256-cdZs78HZUUkYm1LjPSjCSUZZVWTvYIee3RP4fjgk7/0=","manifest.webmanifest":"sha256-E6RyindkT/r8KX08bZlNHMQFda1naFCJy6+0ondQiD8=","icon-180.png":"sha256-FkZSkt05Auo+jgGb2r80/CUtUzBkVaVz5DE2/dqcNRg=","icon-192.png":"sha256-Z9ByBXnnL+9+7se9O7P0O+ToX6FaTMnYbyOVZL3DZ4A=","icon-512.png":"sha256-infKxm6ysrj7FWXYAiiOdwFU9UHgZPElyfr9TAW7TFc=","app.js":"sha256-ly5IwYm10Om3Vw0lejaH7dqdJjj57W1BbGhxYPC/7Xk=","engine.js":"sha256-OT05os8v1Uh9QWLERilCWsmP2yfJZnj9BQSC4Kbjetc=","converter.js":"sha256-PvLLfpzBcKcKCT8dhom4sq+A3jKnOxaqxRYJ6G30gsE=","graph.js":"sha256-4MNv8FKbzx+jBIB7spBWSceeJkYMBILrxmO9B1cFv7k=","math.js":"sha256-hlt3hK4Jl5skItlPoPTfaUhC7Ezwkj7xjNOmJDCPR+k=","files.js":"sha256-vGIa4kp6r3zNO2zIVMP1O9EcZEG5e+D8G25MSdatbxg=","index.html":"sha256-0ntjAtStyZEDf0UTXeg0bGO4YsINtwTi6nyMyvK6y1s="};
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
