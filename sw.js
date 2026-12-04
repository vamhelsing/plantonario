/* Plantonário: guarda o app no aparelho para abrir sem internet */
const CACHE = 'plantonario-v2';
const ARQS = ['./', 'index.html', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin && /^\/(cal|api)\//.test(url.pathname)) return; // calendário: sempre direto do servidor
  if (url.origin === location.origin) {
    // páginas e arquivos do app: tenta a internet (para pegar atualizações) e usa a cópia guardada se estiver sem rede
    e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req.mode === 'navigate' ? 'index.html' : req, c)); } return r; })
      .catch(() => caches.match(req.mode === 'navigate' ? 'index.html' : req, {ignoreSearch: true}).then(r => r || caches.match('index.html'))));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    // fontes: usa a cópia guardada e renova em segundo plano
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(r => { c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })));
  }
});
