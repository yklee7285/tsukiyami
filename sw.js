// Lets the site open without a connection. Pages and code come from the network when it answers, so updates show at once.
// Pictures are kept after their first use: raise the number in PICS when a picture file changes.
const SHELL = 'tsukiyami-shell-1', PICS = 'tsukiyami-pics-1';
const FILES = ['./', 'css/style.css', 'css/play.css', 'js/app.js', 'js/deck.js', 'js/store.js', 'js/moon.js', 'js/pairs.js', 'js/picture.js', 'js/play.js', 'data/cards.json', 'favicon.svg', 'manifest.webmanifest', 'icons/icon-192.png',
  'fonts/marcellus-latin-400-normal.woff2', 'fonts/marcellus-latin-ext-400-normal.woff2', 'fonts/figtree-latin-wght-normal.woff2', 'fonts/figtree-latin-ext-wght-normal.woff2'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })))));
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  // Other sites can share this address, so only this site's own old copies are removed.
  for (const k of await caches.keys()) if (k.startsWith('tsukiyami-') && k !== SHELL && k !== PICS) await caches.delete(k);
  await self.clients.claim();
})()));

async function picture(req) {
  const c = await caches.open(PICS), kept = await c.match(req.url);
  if (kept) return kept;
  try {
    const res = await fetch(req);
    if (res.ok) await c.put(req.url, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    const small = await c.match(req.url.replace(/\/([\w-]+\.jpg)$/, '/thumbs/$1')); // offline: the small picture will do
    if (small) return small;
    throw err;
  }
}
async function page(e, key) {
  const c = await caches.open(SHELL);
  const net = fetch(key, { cache: 'no-cache' }).then(async (res) => { if (res.ok) await c.put(key, res.clone()).catch(() => {}); return res; });
  e.waitUntil(net.catch(() => {}));
  const slow = new Promise((done) => setTimeout(done, 4000)).then(() => c.match(key));
  try { return (await Promise.race([net, slow])) ?? (await net); } catch (err) { const kept = await c.match(key); if (kept) return kept; throw err; }
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), root = self.registration.scope;
  if (e.request.method !== 'GET' || !url.href.startsWith(root)) return;
  const path = url.href.slice(root.length).split(/[?#]/)[0];
  if (path.startsWith('cards/')) e.respondWith(picture(e.request));
  else if (e.request.mode === 'navigate' ? path === '' || path === 'index.html' : FILES.includes(path)) e.respondWith(page(e, root + (path === 'index.html' ? '' : path)));
});
