/* Mi Peso — service worker.
   Red primero para el HTML, saltándose la caché del navegador (así siempre ves la última versión si hay señal),
   caché primero para iconos y manifiesto. Sin internet, abre desde la caché. */

const CACHE = "mipeso-v8";
const BASE = new URL("./", self.location).pathname;
const ARCHIVOS = [BASE, BASE + "index.html", BASE + "manifest.json",
                  BASE + "icon-192.png", BASE + "icon-512.png", BASE + "icon-maskable.png"];

self.addEventListener("install", (ev) => {
  ev.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ARCHIVOS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (ev) => {
  const req = ev.request;
  if (req.method !== "GET") return;
  if (new URL(req.url).origin !== self.location.origin) return;

  // El documento: red primero, caché como respaldo.
  if (req.mode === "navigate" || req.destination === "document") {
    ev.respondWith(
      fetch(req, { cache: "no-cache" })
        .then((res) => {
          const copia = res.clone();
          caches.open(CACHE).then((c) => c.put(BASE + "index.html", copia)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(BASE + "index.html").then((r) => r || caches.match(BASE)))
    );
    return;
  }

  // Lo demás: caché primero.
  ev.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.ok) {
        const copia = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copia)).catch(() => {});
      }
      return res;
    }))
  );
});
