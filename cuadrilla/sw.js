/* La Cuadrilla service worker — app shell cache so the app opens instantly
   and works offline. The backend (script.google.com) is never cached.
   Only plain GETs of the app's own files are kept: an address with a "?" in it is never stored,
   so an old connect link (?c=…) cannot be left in the cache. */
const V = "cuadrilla-v45";
const HOME = new URL("./", self.location).pathname; // the app's own folder
const SHELL = ["./", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-180.png", "./plan.js", "./rough.js", "./floor.js", "./today.js", "./crew.js", "./insights.js", "./team.js", "./own.js", "./sign.js", "./motion.js", "./briefpdf.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k.indexOf("cuadrilla-") === 0).map(k => caches.delete(k))))
      // and nothing with a query string stays in the cache that is kept
      .then(() => caches.open(V)).then(c => c.keys().then(rs => Promise.all(rs.filter(r => new URL(r.url).search).map(r => c.delete(r)))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // live data passes straight through
  // network first so updates land, cache as the offline fallback
  e.respondWith(
    fetch(e.request).then(r => {
      // keep only a good answer to a plain GET of one of the app's own files, with no query string
      if (!url.search && url.pathname.indexOf(HOME) === 0 && r.ok && r.type === "basic") {
        const copy = r.clone();
        caches.open(V).then(c => c.put(e.request, copy));
      }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(m => m || caches.match("./")))
  );
});

/* real notifications: the backend pushes {t,b}; show it, tap opens the app */
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) {}
  e.waitUntil(self.registration.showNotification(d.t || "La Cuadrilla", {
    body: d.b || "Something new on the rota.",
    icon: "icon-192.png",
    badge: "icon-192.png",
    tag: d.tag || "cuadrilla",
    data: { url: "./" },
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    for (const w of ws) { if ("focus" in w) return w.focus(); }
    return clients.openWindow("./");
  }));
});
