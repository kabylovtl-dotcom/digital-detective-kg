// Кэширует всю игру после первой загрузки; /api всегда идёт в сеть.
const CACHE = "ddkg-v3";
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "./index.html", "./manifest.webmanifest"]))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/api/")) return;
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((r) => { caches.open(CACHE).then((c) => c.put("./index.html", r.clone())); return r; }).catch(() => caches.match("./index.html")));
    return;
  }
  // Голос вступления: качаем файл целиком (без Range) один раз, дальше отдаём из кэша — работает офлайн
  if (url.pathname.includes("/audio/")) {
    e.respondWith(caches.open(CACHE).then((c) => c.match(url.pathname).then((hit) => hit || fetch(url.pathname).then((r) => { if (r.ok && r.status === 200) c.put(url.pathname, r.clone()); return r; }))));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); } return r; })));
});
