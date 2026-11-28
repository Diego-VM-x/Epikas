const CACHE_VERSION = "v3";
const CACHE_NAME = `epikas-${CACHE_VERSION}`;
const PRECACHE_URLS = ["/", "/favicon.svg", "/manifest.json", "/og-image.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
        )
      )
  );
  self.clients.claim();
});

/** Solo para assets con hash: son inmutables, se sirven de caché y se refrescan al fondo. */
async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response && response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => cached);
  return cached || network;
}

/**
 * Todo lo demás (API, /api/image, banners subidos, imágenes, documentos):
 * NETWORK FIRST. La versión fresca gana siempre; la caché solo se usa si la red falla.
 * Una URL con query (p. ej. ?v=...) también consulta la red primero, así que un
 * banner reemplazado nunca se sirve de una entrada vieja mientras haya conexión.
 */
async function networkFirst(request, offlineFallback) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return (
      (await cache.match(request)) ||
      (offlineFallback ? await cache.match(offlineFallback) : undefined) ||
      Response.error()
    );
  }
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;

  // Assets con hash: cache-first (son inmutables).
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(staleWhileRevalidate(event.request));
    return;
  }

  // Navegaciones y cualquier otro recurso mismo origen: network-first con
  // fallback offline. Las navegaciones caen a "/" cuando no hay caché exacta.
  event.respondWith(
    networkFirst(event.request, event.request.mode === "navigate" ? "/" : undefined)
  );
});
