/* Papounidis-Barbershop offline app shell. Bump CACHE_NAME after frontend changes. */
const CACHE_NAME = "papounidis-shell-v19";
const SUPABASE_SDK_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1";
const APP_SCOPE = self.registration.scope;
const APP_URL = (path) => new URL(path, APP_SCOPE).href;
const APP_HOME = APP_URL("index.html");
const ASSETS = [
  APP_URL("."),
  APP_HOME,
  APP_URL("style.css"),
  APP_URL("app.js"),
  APP_URL("manifest.json"),
  APP_URL("favicon.png"),
  APP_URL("apple-touch-icon.png"),
  APP_URL("photos/background.JPG"),
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(ASSETS);
    // Best-effort precache of Supabase JS so the app can start offline later.
    try {
      const response = await fetch(SUPABASE_SDK_URL, { mode: "cors", cache: "no-cache" });
      if (response.ok) await cache.put(SUPABASE_SDK_URL, response.clone());
    } catch (error) {
      console.warn("Supabase SDK was not precached:", error);
    }
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => key !== CACHE_NAME ? caches.delete(key) : Promise.resolve()));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Cache-first for the pinned Supabase browser SDK.
  if (url.href === SUPABASE_SDK_URL && request.destination === "script") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(SUPABASE_SDK_URL);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok) await cache.put(SUPABASE_SDK_URL, response.clone());
        return response;
      } catch (error) {
        return new Response("Supabase SDK is not cached yet. Open the app online once, then retry offline.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
    })());
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(APP_HOME)));
    return;
  }

  if (ASSETS.includes(request.url)) {
    event.respondWith(caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      }).catch(() => caches.match(APP_HOME));
    }));
    return;
  }

  // Runtime cache for same-origin static resources that are added later.
  if (url.origin === self.location.origin && request.destination !== "document") {
    event.respondWith(fetch(request).then((response) => {
      if (response && response.ok) {
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
      }
      return response;
    }).catch(() => caches.match(request)));
  }
});
