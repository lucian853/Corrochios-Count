// Corrochio's Count — keeps the app shell cached so it opens even with no signal.
const CACHE = 'cc-v50';
const BOTTLE = 'mrb-bottle-3'; // the bottle reader: big, kept until this name changes (change it whenever a file in bottle/ changes)
const TRAIN = 'mrb-train'; // the locked training files: big, and their names change with every version, so each is kept until a new one arrives
const PICS = 'mrb-pics'; // our own bottle pictures, kept between versions
const BOTTLE_SMALL = ['bottle/core.js', 'bottle/match.js', 'bottle/alias.js', 'bottle/app.js', 'bottle/worker.js', 'bottle/known.json', 'bottle/known.bin', 'bottle/chars.json'];
const BOTTLE_BIG = ['find.onnx', 'read.onnx', 'look.onnx', 'ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs', 'ort.wasm.min.js']; // the same files since mrb-bottle-2: taken over from there, not downloaded again
const SHELL = ['./', 'index.html', 'catalog.js', 'catalog-images.js', 'scanner.js', 'today.js', 'sketch.jpg', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'door.svg', 'mrb-back.webp', 'mrb-ring.webp', 'mrb-head.webp', 'training/'];

self.addEventListener('install', e => {
  e.waitUntil(Promise.all([caches.open(CACHE).then(c => c.addAll(SHELL)), caches.open(BOTTLE).then(c => c.addAll(BOTTLE_SMALL)).then(carry)]).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => (k.startsWith('cc-v') && k !== CACHE) || (k.startsWith('mrb-bottle-') && k !== BOTTLE)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // API calls go to the network
  if (url.pathname.startsWith(new URL('cuadrilla/', self.registration.scope).pathname)) return; // the other app looks after its own pages
  if (url.pathname.startsWith(new URL('bottle/', self.registration.scope).pathname)) { e.respondWith(bottle(e.request)); return; }
  if (/\/training\/(t|b\d)-[0-9a-f]+\.bin$/.test(url.pathname)) { e.respondWith(lockedFile(e.request)); return; }
  if (url.pathname.startsWith(new URL('pics/', self.registration.scope).pathname)) { e.respondWith(own(e.request)); return; }
  if (url.pathname.includes('/training/a/')) { e.respondWith(picture(e)); return; }
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok && !url.search) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(m => m || caches.match('index.html')))
  ); // an address with something after a ? is never kept
});

// a locked training file (t = the training, b1 to b5 = the large bottle pictures): from the phone when it is there; a new version takes the place of the old one of the same kind
async function lockedFile(req) {
  const c = await caches.open(TRAIN), hit = await c.match(req), kind = u => u.split('/').pop().split('-')[0];
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) {
    await c.put(req, r.clone()).catch(() => {});
    for (const k of await c.keys()) if (k.url.endsWith('.bin') && k.url !== req.url && kind(k.url) === kind(req.url)) await c.delete(k);
  }
  return r;
}
// the big reader files move over from the version before
async function carry() {
  if (!(await caches.has('mrb-bottle-2').catch(() => false))) return;
  const old = await caches.open('mrb-bottle-2'), c = await caches.open(BOTTLE);
  for (const k of await old.keys()) if (BOTTLE_BIG.includes(new URL(k.url).pathname.split('/').pop()) && !(await c.match(k))) await c.put(k, await old.match(k)).catch(() => {});
}
// the bottle reader: from the phone when it is there
async function bottle(req) {
  const c = await caches.open(BOTTLE), hit = await c.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) c.put(req, r.clone()).catch(() => {});
  return r;
}
// our own bottle pictures: kept the first time one is shown; the name changes when the picture does
async function own(req) {
  const c = await caches.open(PICS), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) c.put(req, r.clone()).catch(() => {});
  return r;
}
// training pictures: from the phone at once, refreshed quietly behind
async function picture(e) {
  const c = await caches.open(TRAIN), hit = await c.match(e.request);
  const fresh = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()).catch(() => {}); return r; });
  if (!hit) return fresh;
  e.waitUntil(fresh.catch(() => {}));
  return hit;
}
