// Taxeer service worker
const SHELL = 'taxeer-shell-v1';
const MEDIA = 'taxeer-media-v1';
const ASSETS = ['/', '/app.css', '/app.js', '/icons/icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => ![SHELL, MEDIA, 'share-inbox'].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);

  // Web Share Target: screenshots / links shared from another app
  if (req.method === 'POST' && url.pathname === '/share') {
    e.respondWith((async () => {
      try {
        const form = await req.formData();
        const files = form.getAll('images').filter(f => f && f.size);
        await caches.delete('share-inbox');
        const cache = await caches.open('share-inbox');
        await Promise.all(files.slice(0, 8).map((f, i) => cache.put(`/inbox/${i}`, new Response(f, { headers: { 'content-type': f.type || 'image/jpeg' } }))));
        await cache.put('/inbox/meta', new Response(JSON.stringify({
          files: Math.min(files.length, 8), title: form.get('title') || '', text: form.get('text') || '', url: form.get('url') || '',
        })));
      } catch {}
      return Response.redirect('/#/new?shared=1', 303);
    })());
    return;
  }

  if (req.method !== 'GET') return;

  // photos and fonts: cache first
  if (url.pathname.startsWith('/media/') || url.hostname.includes('fonts.g')) {
    e.respondWith(caches.open(MEDIA).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }

  if (url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname === '/manifest.webmanifest') return;

  // app shell: network first, fall back to cache (offline)
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(req.mode === 'navigate' ? '/' : req, copy)); }
    return res;
  }).catch(async () => (await caches.match(req.mode === 'navigate' ? '/' : req)) || (await caches.match('/'))));
});
