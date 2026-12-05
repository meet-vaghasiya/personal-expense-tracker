// Daily Spending service worker: works offline and receives shared screenshots.
// Nothing here talks to any server; shared files go into a local cache for the app to read.
// Bump VERSION on every change so installed copies pick it up.
const VERSION = "v4";
const APP = "app-" + VERSION;
const INBOX = "share-inbox";
const FILES = [
  "./", "./index.html", "./app.js", "./styles.css", "./manifest.webmanifest",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-192-maskable.png", "./icons/icon-512-maskable.png",
  "./vendor/pdf.min.js", "./vendor/pdf.worker.min.js",
  "./vendor/tesseract.min.js", "./vendor/worker.min.js",
  "./vendor/tesseract-core-simd-lstm.wasm.js", "./vendor/tesseract-core-lstm.wasm.js",
  "./vendor/eng.traineddata"
];
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(APP);
    // cache: "reload" skips the browser's own HTTP cache, so a new version never stores an old file
    await c.addAll(FILES.map(f => new Request(f, {cache: "reload"})));
    // Version 2 has no Refresh button, so moving off it happens straight away.
    // From now on a new version waits until you tap Refresh in the app.
    if (await caches.has("app-v2")) { self.fromV2 = true; self.skipWaiting(); }
  })());
});
self.addEventListener("message", e => { if (e.data === "skipWaiting") self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== APP && k !== INBOX).map(k => caches.delete(k)));
    await self.clients.claim();
    // An app still showing version 2 can't show the Refresh bar, so reload it into the new version once.
    if (self.fromV2) for (const c of await self.clients.matchAll({type: "window"})) c.navigate(c.url).catch(() => {});
  })());
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method === "POST" && url.pathname.endsWith("/share-target")) {
    e.respondWith((async () => {
      const form = await e.request.formData();
      const inbox = await caches.open(INBOX);
      let n = 0;
      for (const f of form.getAll("files")) {
        if (!(f instanceof File)) continue;
        await inbox.put("./inbox/" + Date.now() + "-" + (n++), new Response(f, {headers: {"Content-Type": f.type || "application/octet-stream", "X-Name": encodeURIComponent(f.name || "")}}));
      }
      const text = [form.get("title"), form.get("text")].filter(Boolean).join("\n");
      if (text) await inbox.put("./inbox/" + Date.now() + "-text", new Response(text, {headers: {"Content-Type": "text/plain"}}));
      return Response.redirect("./?shared=1", 303);
    })());
    return;
  }
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, {ignoreSearch: url.pathname.endsWith("/") || url.pathname.endsWith("index.html")}).then(r => r || fetch(e.request)));
});
