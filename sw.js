// Guarda o app no celular para abrir mesmo sem internet.
const CACHE = "enxoval-sofia-v3";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-lilas-192.png", "icon-lilas-512.png", "icon-lilas-maskable.png", "apple-touch-icon-lilas.png"];
const CACHEABLE = [self.location.origin, "https://www.gstatic.com", "https://fonts.googleapis.com", "https://fonts.gstatic.com"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (!CACHEABLE.includes(url.origin)) return; // Firestore e login vão direto para a rede
  if (url.origin === self.location.origin && url.pathname.startsWith("/__/")) return;
  // Arquivos do próprio app: busca a versão nova na internet; sem internet, usa a guardada
  if (url.origin === self.location.origin) {
    e.respondWith(caches.open(CACHE).then(c => fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; })
      .catch(() => c.match(req, { ignoreSearch: true }).then(hit => hit || c.match("index.html")))));
    return;
  }
  // Bibliotecas e fontes: usa a guardada na hora e atualiza em segundo plano
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req);
    const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
