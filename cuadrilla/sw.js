/* La Cuadrilla service worker — app shell cache so the app opens instantly
   and works offline. The backend (script.google.com) is never cached. */
const V = "cuadrilla-v40";
const SHELL = ["./", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-180.png", "./plan.js", "./rough.js", "./floor.js", "./today.js", "./team.js", "./own.js", "./motion.js", "./briefpdf.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // live data passes straight through
  // network first so updates land, cache as the offline fallback
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(V).then(c => c.put(e.request, copy));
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
