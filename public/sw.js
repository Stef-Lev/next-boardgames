const CACHE_NAME = "boardgames-offline-v2";
const ROUTES = [
  "/",
  "/yahtzee/single",
  "/othello/single",
  "/connect-4/single",
  "/battleship/single",
];
const STATIC_ASSETS = [
  "/audio/battleship/bomb.mp3",
  "/audio/battleship/hit.mp3",
  "/audio/battleship/music.mp3",
  "/audio/connect-4/connect4_night.mp3",
  "/audio/connect-4/disc.mp3",
  "/audio/othello/clicking-effect.mp3",
  "/audio/othello/othello_night.mp3",
  "/audio/yahtzee/dice_roll.mp3",
  "/audio/yahtzee/yahtzee.mp3",
  "/audio/yahtzee/yahtzee_night.mp3",
];

function getAssets(html) {
  const assets = new Set();
  const references = html.matchAll(/(?:src|href)=["']([^"']+)["']/g);

  for (const [, reference] of references) {
    const url = new URL(reference.replaceAll("&amp;", "&"), self.location.origin);
    if (
      url.origin === self.location.origin &&
      (url.pathname.startsWith("/_next/static/") ||
        url.pathname.startsWith("/audio/") ||
        url.pathname.startsWith("/images/"))
    ) {
      assets.add(url.href);
    }
  }

  return assets;
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    for (const route of ROUTES) {
      const url = new URL(route, self.location.origin);
      const response = await fetch(url, {
        cache: "reload",
        headers: { Accept: "text/html" },
      });

      if (!response.ok) {
        throw new Error(`Unable to cache offline route ${route}: ${response.status}`);
      }

      const html = await response.clone().text();
      await cache.put(url.href, response);

      const assets = new Set([...getAssets(html), ...STATIC_ASSETS.map((path) => new URL(path, self.location.origin).href)]);
      await Promise.all([...assets].map(async (assetUrl) => {
        const assetResponse = await fetch(assetUrl, { cache: "reload" });
        if (assetResponse.ok) await cache.put(assetUrl, assetResponse);
      }));
    }

    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames
      .filter((name) => name.startsWith("boardgames-offline-") && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(url.href, response.clone());
        return response;
      } catch {
        const cached = await cache.match(request, { ignoreVary: true });
        if (cached) return cached;
        throw new Error(`No offline page is available for ${url.pathname}`);
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      let response;

      try {
        response = await fetch(request, { cache: "no-cache" });
      } catch {
        const cached = await cache.match(request, { ignoreVary: true });
        if (cached) return cached;
        throw new Error(`No offline asset is available for ${url.pathname}`);
      }

      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
    return;
  }

  if (url.pathname.startsWith("/audio/") ||
      url.pathname.startsWith("/images/")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreVary: true });
      if (cached) return cached;

      const response = await fetch(request);
      if (response.ok) await cache.put(url.href, response.clone());
      return response;
    })());
  }
});
