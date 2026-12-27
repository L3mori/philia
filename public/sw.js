const CACHE = "philia-v8";
const BASE_PATH = self.location.pathname.replace(/\/sw\.js$/, "") || "";
const PRECACHE = [
  `${BASE_PATH}/`,
  `${BASE_PATH}/manifest.webmanifest`,
  `${BASE_PATH}/apple-touch-icon.png`,
  `${BASE_PATH}/icons/icon-192.png`,
  `${BASE_PATH}/icons/icon-512.png`,
  `${BASE_PATH}/icon.svg`,
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.pathname.includes("/api/")) return;

  const isNavigation = request.mode === "navigate" || request.destination === "document";
  const isAsset =
    url.pathname.includes("/_next/") ||
    url.pathname.endsWith(".js") ||
    url.pathname.endsWith(".css");

  event.respondWith(
    (async () => {
      if (isNavigation || isAsset) {
        try {
          const fresh = await fetch(request);
          if (fresh.ok && request.url.startsWith(self.location.origin)) {
            const cache = await caches.open(CACHE);
            cache.put(request, fresh.clone());
          }
          return fresh;
        } catch {
          const cached = await caches.match(request);
          if (cached) return cached;
          throw new Error("offline");
        }
      }

      const cached = await caches.match(request);
      if (cached) return cached;
      const fresh = await fetch(request);
      if (fresh.ok && request.url.startsWith(self.location.origin)) {
        const cache = await caches.open(CACHE);
        cache.put(request, fresh.clone());
      }
      return fresh;
    })(),
  );
});
