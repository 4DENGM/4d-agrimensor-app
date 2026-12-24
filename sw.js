/* 4D Agrimensor — service worker: funciona sem internet e mostra as notificações do alarme */
const CACHE = 'agr4d-v17', MAPA = 'agr4d-mapa'; // MAPA: estradas que a equipe guardou, não são apagadas nas atualizações
const SHELL = ['./', 'index.html', 'vistoria.js?v=5', 'mapa.js?v=3', 'voo.js?v=3', 'manifest.webmanifest', 'logo-4d.png', 'campo-aba.png', 'campo-180.png', 'campo-192.png', 'campo-512.png', 'campo-maskable-512.png', 'selo-96.png'];
const EXTRA = ['maplibre-gl.js?v=4.7.1', 'letra-r.pbf', 'letra-b.pbf']; // programa do mapa: não segura a instalação

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== MAPA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
  caches.open(CACHE).then(c => c.addAll(EXTRA)).catch(() => {});
});

/* Página: tenta a rede primeiro (para receber atualizações) e usa a cópia salva sem sinal ou com sinal fraco (4 s).
   Demais arquivos (ícones, fonte): cópia salva primeiro. */
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.url.startsWith('https://tiles.openfreemap.org/') || r.url.startsWith('https://api.met.no/')) return;
  if (r.mode === 'navigate') {
    const rede = fetch(r).then(res => { if (res.ok && !res.redirected) { const cp = res.clone(); caches.open(CACHE).then(c => c.put('index.html', cp)); } return res; });
    const salva = () => caches.match('index.html');
    e.waitUntil(rede.catch(() => {}));
    e.respondWith(Promise.race([rede.then(res => res.ok ? res : salva().then(s => s || res)), new Promise(ok => setTimeout(ok, 4000)).then(salva).then(s => s || rede)]).catch(() => salva()));
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
    if (res.ok && (r.url.startsWith(self.location.origin) || r.url.includes('fonts.g'))) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => hit)));
});

/* Tocar na notificação abre o app (ou traz para a frente) */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow('./');
  }));
});

/* Pronto para a etapa com servidor: notificação push do fim do rastreio */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Tempo de rastreio concluído', {
    body: d.body || 'Confira a altura da antena antes de desligar o equipamento.',
    icon: 'campo-192.png', badge: 'selo-96.png', tag: d.tag || 'rastreio', renotify: true, requireInteraction: true,
    vibrate: [400, 200, 400, 200, 400]
  }));
});
