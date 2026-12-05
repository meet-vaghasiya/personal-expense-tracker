// Daily Spending service worker: works offline and receives shared screenshots.
// Nothing here talks to any server but this site; shared files go into a local cache for the app to read.
//
// How updates reach every installed copy, with nothing to tap:
// - The page itself (index.html) is fetched fresh from the site on every open and only falls back
//   to the saved copy when offline, so opening the app always shows the newest version.
// - index.html loads app.js and styles.css with ?v=VERSION, so a page never mixes old and new code.
// - The big reader files (OCR, PDF) live in their own cache that survives app updates, so a new
//   version only downloads about 100 KB and is ready within a second or two.
// - A new service worker takes over straight away, and copies still running the old
//   "always from the saved copy" versions (1 to 4) are reloaded into the new one once.
//
// When you change the app: bump VERSION here, APP_VERSION in app.js, "v" in version.json and the ?v= in index.html.
// Bump LIB only when a file in vendor/ changes.
const VERSION = "5";
const LIB = "lib-1";
const SHELL = "shell";
const INBOX = "share-inbox";
const SHELL_FILES = ["./", "./app.js?v=" + VERSION, "./styles.css?v=" + VERSION, "./manifest.webmanifest",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-192-maskable.png", "./icons/icon-512-maskable.png"];
const LIB_FILES = ["./vendor/pdf.min.js", "./vendor/pdf.worker.min.js", "./vendor/tesseract.min.js", "./vendor/worker.min.js",
  "./vendor/tesseract-core-simd-lstm.wasm.js", "./vendor/tesseract-core-lstm.wasm.js", "./vendor/eng.traineddata"];
const LEGACY = /^app-v\d+$/; // caches from versions 1 to 4, which served everything from the saved copy

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const shell = await caches.open(SHELL);
    await shell.addAll(SHELL_FILES.map(f => new Request(f, {cache: "no-cache"})));
    // Reader files: reuse what is already on the phone (from any older version) instead of downloading 15 MB again.
    const lib = await caches.open(LIB);
    for (const f of LIB_FILES) {
      if (await lib.match(f)) continue;
      const old = await caches.match(f);
      if (old) await lib.put(f, old);
    }
    // Anything still missing is fetched in the background later; it must not hold the update back.
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    const legacy = keys.some(k => LEGACY.test(k));
    await Promise.all(keys.filter(k => k !== SHELL && k !== LIB && k !== INBOX).map(k => caches.delete(k)));
    // Drop app.js / styles.css of earlier versions from the shell cache.
    const shell = await caches.open(SHELL);
    for (const r of await shell.keys()) { const v = new URL(r.url).searchParams.get("v"); if (v && v !== VERSION) await shell.delete(r); }
    await self.clients.claim();
    // Copies running versions 1 to 4 show an old page from the saved copy. Reload them once into this version.
    if (legacy) for (const c of await self.clients.matchAll({type: "window"})) c.navigate(c.url).catch(() => {});
    fillLib();
  })());
});

async function fillLib() {
  const lib = await caches.open(LIB);
  for (const f of LIB_FILES) {
    if (await lib.match(f)) continue;
    try { const r = await fetch(new Request(f, {cache: "reload"})); if (r.ok) await lib.put(f, r); } catch (_) {}
  }
}

const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("slow")), ms))]);

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method === "POST" && url.pathname.endsWith("/share-target")) {
    e.respondWith((async () => {
      const form = await req.formData();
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
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.endsWith("/version.json")) return; // always straight from the site

  // The page: newest from the site, saved copy only when offline or the line is very slow.
  if (req.mode === "navigate" || url.pathname.endsWith("/index.html")) {
    e.respondWith((async () => {
      const shell = await caches.open(SHELL);
      try {
        const r = await timeout(fetch(new Request("./", {cache: "no-cache"})), 6000);
        if (r.ok) { await shell.put("./", r.clone()); return r; }
      } catch (_) {}
      return (await shell.match("./")) || fetch(req);
    })());
    return;
  }

  // Everything else: saved copy first (app.js and styles.css carry their version in the address).
  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    const r = await fetch(req);
    if (r.ok && (url.searchParams.has("v") || url.pathname.includes("/vendor/"))) {
      const c = await caches.open(url.pathname.includes("/vendor/") ? LIB : SHELL);
      c.put(req, r.clone()).catch(() => {});
    }
    return r;
  })());
});
