// Daily Spending service worker: works offline and receives shared screenshots.
// Nothing here talks to any server; shared files go into a local cache for the app to read.
const VERSION = "v1";
const APP = "app-" + VERSION;
const INBOX = "share-inbox";
const FILES = [
  "./", "./index.html", "./app.js", "./styles.css", "./manifest.webmanifest",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-192-maskable.png", "./icons/icon-512-maskable.png",
  "./vendor/pdf.min.js", "./vendor/pdf.worker.min.js",
  "./vendor/tesseract.min.js", "./vendor/worker.min.js",
  "./vendor/tesseract-core-simd-lstm.wasm.js", "./vendor/tesseract-core-lstm.wasm.js",
  "./vendor/eng.traineddata.gz"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== APP && k !== INBOX).map(k => caches.delete(k)))).then(() => self.clients.claim()));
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
