importScripts("./precache.js");

const cachePrefix = "ular-tangga-gizi-v2-";
const version = typeof PRECACHE_VERSION !== "undefined" ? PRECACHE_VERSION : "1";
const filesToCache = Array.isArray(typeof PRECACHE_FILES !== "undefined" ? PRECACHE_FILES : null)
  ? PRECACHE_FILES
  : [];
const cacheName = cachePrefix + version;
const scope = self.registration.scope;
const rootUrl = new URL("./", scope).href;
const indexUrl = new URL("index.html", scope).href;

async function toCleanResponse(response) {
  if (!response.redirected) return response;
  const body = await response.arrayBuffer();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: new Headers(response.headers),
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const results = await Promise.allSettled(
      filesToCache.map(async (file) => {
        const target = file === "index.html" ? rootUrl : new URL(file, scope).href;
        const req = new Request(target, { cache: "reload" });
        const res = await fetch(req);
        if (!res.ok) throw new Error(`HTTP ${res.status} for ${file}`);
        const clean = await toCleanResponse(res);
        await cache.put(target, clean.clone());
        if (file === "index.html") {
          await cache.put(indexUrl, clean);
        }
      }),
    );
    const idx = filesToCache.indexOf("index.html");
    if (idx !== -1 && results[idx]?.status === "rejected") {
      throw new Error("index.html gagal disimpan untuk mode offline");
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names
        .filter((name) => name.startsWith("ular-tangga-gizi-") && name !== cacheName)
        .map((name) => caches.delete(name)),
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(scope)) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      try {
        const networkRes = await fetch(request);
        if (networkRes.ok) {
          const clean = await toCleanResponse(networkRes.clone());
          await cache.put(rootUrl, clean).catch(() => {});
          return networkRes;
        }
      } catch {
        // Offline: ambil dari cache bersih
      }
      const cached = (await cache.match(rootUrl)) || (await cache.match(indexUrl));
      if (cached) return toCleanResponse(cached);
      return new Response(
        "<!doctype html><meta charset=utf-8><title>Ular Tangga Gizi</title><p>Halaman belum tersimpan. Buka sekali saat online.",
        { headers: { "Content-Type": "text/html; charset=utf-8" } },
      );
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = (await cache.match(request)) || (await cache.match(url.href));
    if (!cached) {
      const response = await fetch(request);
      if (response.ok && response.status === 200 && response.type === "basic" && !response.redirected) {
        await cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    }

    const range = request.headers.get("range");
    return range ? partialResponse(cached, range) : toCleanResponse(cached);
  })());
});

async function partialResponse(response, range) {
  const bytes = await response.arrayBuffer();
  const length = bytes.byteLength;
  const [, first, last] = /^bytes=(\d*)-(\d*)$/.exec(range) ?? [];
  const start = first ? Number(first) : Math.max(0, length - Number(last));
  const end = first && last ? Math.min(Number(last), length - 1) : length - 1;

  if (start >= length || start > end || (!first && !last)) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${length}` },
    });
  }

  const headers = new Headers(response.headers);
  headers.delete("Content-Encoding");
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Range", `bytes ${start}-${end}/${length}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(bytes.slice(start, end + 1), { status: 206, headers });
}