importScripts("./precache.js");

const cachePrefix = "ular-tangga-gizi-";
const cacheName = cachePrefix + PRECACHE_VERSION;
const scope = self.registration.scope;
const indexUrl = new URL("index.html", scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    // Simpan semua aset satu per satu supaya satu berkas bermasalah tidak
    // membatalkan seluruh instalasi (audio besar tetap dicoba disimpan).
    const results = await Promise.allSettled(
      PRECACHE_FILES.map((file) => cache.add(new Request(new URL(file, scope), {
        cache: "reload",
      }))),
    );
    const indexFailed = results[PRECACHE_FILES.indexOf("index.html")]?.status === "rejected";
    if (indexFailed) throw new Error("index.html gagal disimpan untuk mode offline");
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith(cachePrefix) && name !== cacheName)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(scope)) return;

  // Navigasi apa pun (termasuk tautan langsung) dilayani index.html tersimpan
  // agar game tetap terbuka saat HP offline / mode pesawat.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      const cached = await cache.match(indexUrl);
      if (cached) return cached;
      try {
        return await fetch(request);
      } catch {
        return new Response(
          "<!doctype html><meta charset=utf-8><title>Ular Tangga Gizi</title><p>Halaman belum tersimpan. Buka sekali saat online.",
          { headers: { "Content-Type": "text/html; charset=utf-8" } },
        );
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request) || await cache.match(url.href);
    if (!cached) {
      const response = await fetch(request);
      // Simpan aset tambahan (mis. ikon) yang belum masuk daftar precache.
      if (response.ok && response.status === 200 && response.type === "basic") {
        await cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    }

    const range = request.headers.get("range");
    return range ? partialResponse(cached, range) : cached;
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

