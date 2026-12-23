// Files are fetched with cache: "reload" so a new version never stores a stale copy from the browser cache.
// Bump VERSION whenever any file changes so phones fetch the new copy.
const VERSION = "v100.3";
// A locked preview copy (…/preview/v0.42/) has its own store, which the live app leaves alone.
const PREVIEW = (self.registration.scope.match(/\/preview\/(v[\d.]+)\//) || [])[1], STORE = PREVIEW ? "preview-" + PREVIEW : VERSION;
const FILES = ["./", "index.html", "manifest.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(STORE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => !PREVIEW && k !== STORE && !k.startsWith("preview-")).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
