// VeloNav service worker: the app shell works offline (GPX import + Bluetooth send).
// Map tiles, address search and routing still need the network.
const CACHE = "velonav-v1";
const SHELL = [
  "./", "index.html", "manifest.json", "icon.svg", "icon-192.png", "icon-512.png",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  const isShell = SHELL.some(s => e.request.url.endsWith(s.replace("./", "/")) || e.request.url === s) ||
                  (url.origin === location.origin && e.request.mode === "navigate");
  if (!isShell || e.request.method !== "GET") return;          // tiles / APIs: network only
  e.respondWith(
    fetch(e.request).then(r => {                                // network first, keeps the page fresh
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html")))
  );
});
