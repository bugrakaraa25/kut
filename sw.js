// İnternet varsa hep son sürümü açar, yoksa telefonda kalan kopyayla çalışır
const AD = 'kut-oyunu', DOSYA = ['./', 'index.html', 'motor.js', 'ag.js', 'manifest.webmanifest', 'ikon-180.png', 'ikon-192.png', 'ikon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(AD).then(c => c.addAll(DOSYA))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request).then(y => {
    if (y.ok) { const k = y.clone(); e.waitUntil(caches.open(AD).then(c => c.put(e.request, k))); }
    return y;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
