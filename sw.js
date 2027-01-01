// Lets the app open without internet. Keeps copies of the app's own files. It never sees or stores anything a person writes.
const NAME = 'with-all-b5266d563f', OWN = ['./', 'manifest.webmanifest', 'icon-192-4b2c36.png', 'icon-512-4b2c36.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(async c => {
  await c.addAll(OWN.map(u => new Request(u, { cache: 'reload' })));
}).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('with-all-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keep = (key, r) => { if (r && (r.ok || r.type === 'opaque')) { const c = r.clone(); caches.open(NAME).then(x => x.put(key, c)).catch(() => {}); } return r; };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (r.mode === 'navigate') {                    // the newest version if all of it is here within a good second, otherwise the kept copy at once. The newest one is then kept for next time.
    const home = new URL('./', self.registration.scope).href; if (![home, home + 'index.html'].includes(u.origin + u.pathname)) return;          // only the app itself, never another page in a folder below it
    const net = fetch(r).then(async x => { if (!x.ok) throw x; const all = await x.blob(), y = new Response(all, { status: 200, headers: x.headers }); keep(home, y); return y; });
    e.waitUntil(net.catch(() => {}));
    e.respondWith(caches.match(home, { ignoreVary: true }).then(kept => kept ? Promise.race([net, new Promise((_, no) => setTimeout(no, 1200))]).catch(() => kept) : net));
  } else if (u.origin === location.origin && u.href.startsWith(self.registration.scope)) {
    e.respondWith(caches.match(r, { ignoreVary: true }).then(x => x || fetch(r).then(y => keep(r, y))));
  }
});
