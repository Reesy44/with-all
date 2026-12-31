// Lets the app open without internet. Keeps copies of the app's own files and its two fonts. It never sees or stores anything a person writes.
const NAME = 'with-all-e1a11f0193', OWN = ['./', 'manifest.webmanifest', 'icon-192-4b2c36.png', 'icon-512-4b2c36.png'];
async function fonts(c) {                          // the page asks for its fonts before this helper is awake, so fetch them here too
  const m = (await (await c.match('./')).text()).match(/https:\/\/fonts\.googleapis\.com\/css2[^"]+/); if (!m) return;
  const url = m[0].replace(/&amp;/g, '&'), r = await fetch(url, { mode: 'cors', credentials: 'omit' }); if (!r.ok) return;
  const css = await r.clone().text(); await c.put(url, r);
  const files = [...css.matchAll(/\/\* latin \*\/[^}]*url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(x => x[1]);
  await Promise.all([...new Set(files)].map(async f => { const y = await fetch(f, { mode: 'cors', credentials: 'omit' }); if (y.ok) await c.put(f, y); }));
}
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(async c => {
  await c.addAll(OWN.map(u => new Request(u, { cache: 'reload' }))); await fonts(c).catch(() => {});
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
  } else if (u.origin === location.origin ? u.href.startsWith(self.registration.scope) : /^fonts\.(googleapis|gstatic)\.com$/.test(u.host)) {
    e.respondWith(caches.match(r, { ignoreVary: true }).then(x => x || fetch(r).then(y => keep(r, y))));
  }
});
